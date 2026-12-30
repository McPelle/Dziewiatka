// 2.2.0: opaska kapitana KAŻDEGO klubu gry — wszystkie podokręgi 16 województw (światy ścieżek), rezerwy, juniorzy, kluby bez pliku herbu,
// klub z kreatora (własny plik herbu i bez niego, od klasy C do najwyższej ligi: po awansie znak nowej ligi), hala i plaża 16 województw.
//   npx tsx scripts/opaska-kapitana/wszystkieKluby.ts     (wywołuje go też tester.ts; kod 1 = błąd)
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import "../naszywki-meczu/atrapaRN";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { cpus } from "node:os"; import { fileURLToPath } from "node:url";
import type { StanGry } from "../../src/engine/types";
console.warn = () => {};
type Wynik = { ile: Record<string, number>; woj: string[]; bledy: string[] };
(async () => {
  const ic = process.argv.indexOf("--czesc"), [nr, z] = ic >= 0 ? process.argv[ic + 1].split("/").map(Number) : [0, 0];
  if (!z) { // światy liczone równolegle; proces potomny oddaje wynik jako JSON
    const n = Math.max(1, Math.min(4, cpus().length));
    const cz = await Promise.all(Array.from({ length: n }, (_, i) => new Promise<Wynik>((dobrze, zle) => { let o = ""; const c = spawn("npx", ["tsx", fileURLToPath(import.meta.url), "--czesc", `${i}/${n}`], { stdio: ["ignore", "pipe", "inherit"] });
      c.stdout.on("data", (d) => (o += d)); c.on("exit", (k) => { const p = o.lastIndexOf("@@"); if (k || p < 0) zle(new Error(`część ${i}: kod ${k}`)); else dobrze(JSON.parse(o.slice(p + 2)) as Wynik); }); })));
    const ile: Record<string, number> = {}, woj = new Set<string>(), bledy: string[] = [];
    for (const c of cz) { for (const [k, v] of Object.entries(c.ile)) ile[k] = (ile[k] ?? 0) + v; c.woj.forEach((w) => woj.add(w)); bledy.push(...c.bledy); }
    if (woj.size !== 16) bledy.push(`województw z klubami: ${woj.size}, ma być 16 (${[...woj].join(", ")})`);
    for (const g of ["kluby", "rezerwy", "bez pliku herbu", "nowe kluby", "kreator", "kreator po awansie", "kreator z plikiem herbu", "juniorzy", "futsal", "plaża"]) if (!ile[g]) bledy.push(`grupa „${g}” pusta — test niczego nie sprawdził`);
    console.log(`9. opaska każdego klubu, ${woj.size} województw: ${Object.entries(ile).map(([k, v]) => `${k} ${v}`).join(", ")}`);
    for (const b of [...new Set(bledy)].slice(0, 25)) console.log(`  ✗ ${b}`);
    console.log(`${bledy.length} błędów`); process.exit(bledy.length ? 1 : 0);
  }
  const { SCIEZKI } = await import("../../src/data/sciezki"); const { nowaGra } = await import("../../src/engine/swiat");
  const { stworzWlasnyKlub, ligaOtwarta } = await import("../../src/engine/wlasnyKlub"); const { strojMeczu, opaskaHali } = await import("../../src/ui/naszywkiObraz");
  const { naszywkiProjektu } = await import("../../src/ui/naszywkiObraz"); const { barwyKlubu } = await import("../../src/data/barwy");
  const { kity } = await import("../../src/ui/strojeDane"); const { uriHerbuGenerowanego } = await import("../../src/ui/herbGenSvg"); const { HERBY } = await import("../../src/data/herby"); const { kluczHerbu } = await import("../../src/ui/herbKlucz");
  const { ligaFP } = await import("../../src/engine/futsalPlaza/liga"); const { naszywkiFP } = await import("../../src/engine/futsalPlaza/umowy"); const { wojZwiazkuKlubu } = await import("../../src/engine/generatorNaszywek/kluby");
  const { zapewnijPrzynaleznosc } = await import("../../src/engine/generatorPrzynaleznosci"); const { zalozKlubZPuli } = await import("../../src/engine/generatorNowychKlubow");
  const { regulaOpaski } = await import("../../src/engine/generatorBrandinguLig/opaskaPrzepisy");
  const ile: Record<string, number> = {}, woj = new Set<string>(), bledy: string[] = []; const licz = (g: string) => (ile[g] = (ile[g] ?? 0) + 1);
  const zle = (t: string) => { if (bledy.length < 200) bledy.push(t); };
  const HEX = /^#[0-9a-f]{6}$/i, plikJest = (u: string) => u.startsWith("data:") || !/^(file:|\/)/.test(u) || existsSync(u.replace(/^file:\/\//, ""));
  /** jedna opaska: jest, ma barwy kompletu albo klubu, herb drużyny i znak z rękawa; zwraca plik znaku */
  const opaska = (s: StanGry, id: string, kto: string, mecz?: unknown): string | undefined => {
    const k = s.kluby[id]; let znak: string | undefined;
    for (const kit of kity(k as never).pole) { let st; try { st = strojMeczu(s as never, (mecz ?? null) as never, id, { kit, bezEdycji: true }); } catch (e) { zle(`${kto}: wyjątek ${String(e).slice(0, 90)}`); return; }
      const o = st.opaski(true)?.kapitan, reg = regulaOpaski(st.naszywki.rozgrywki); if (!o) { zle(`${kto}: brak opaski`); return; }
      const tlo = (o.tlo ?? [o.kolor]).map((x) => x.toLowerCase());
      if (!tlo.every((x) => HEX.test(x)) || o.napis !== "C") zle(`${kto} / ${kit.nazwa}: opaska ${tlo.join("/")} „${o.napis}”`);
      if (!reg.odOrganizatora) { const wolno = [kit.baza, kit.dodatek, ...(k.barwyWlasne ?? barwyKlubu(k.nazwa))].map((x) => x.toLowerCase()); if (!tlo.every((x) => wolno.includes(x))) zle(`${kto} / ${kit.nazwa}: opaska ${tlo.join("/")} spoza barw ${wolno.join("/")}`); }
      const h = o.znaki?.herb?.uri; if (reg.herb !== "brak" && (!h || !plikJest(h))) zle(`${kto}: opaska bez herbu`);
      znak = o.znaki?.znakR?.uri; const rek = st.projekt.prawy[0]?.uri;
      if (reg.znakRozgrywek) { if (!znak) zle(`${kto}: opaska bez znaku rozgrywek`); else if (znak !== rek || !plikJest(znak)) zle(`${kto}: znak opaski inny niż na rękawie`); } }
    return znak;
  };
  const widz = new Set<string>(), znane = new Set<string>(); let i = 0;
  for (const sc of SCIEZKI) { const kl = sc.id.split("-").slice(0, 3).join("-"); if (widz.has(kl)) continue; widz.add(kl); if (i++ % z !== nr) continue; if (process.env.JEDEN && !sc.id.startsWith(process.env.JEDEN)) continue;
    ustawZiarno(900 + i); let s: StanGry; try { s = nowaGra("Tester", sc) as StanGry; zapewnijPrzynaleznosc(s); } catch (e) { zle(`${sc.id}: świat ${String(e).slice(0, 80)}`); continue; }
    for (const l of s.ligi) for (const id of l.kluby) { const k = s.kluby[id]; const kto = `${sc.id} / ${l.nazwa} / ${k.nazwa}`; if (znane.has(`${l.nazwa}|${k.nazwa}`)) continue; znane.add(`${l.nazwa}|${k.nazwa}`);
      opaska(s, id, kto); licz("kluby"); if (k.rezerwaDla || / (II|III|IV)$/.test(k.nazwa)) licz("rezerwy");
      const hk = kluczHerbu(k as never); if (!k.herbWlasny && !(hk && HERBY[hk])) licz("bez pliku herbu"); }
    // klub z kreatora: najniższa liga ścieżki, potem awans szczebel po szczeblu — znak zawsze taki jak u sąsiadów z nowej ligi
    { const od = [...s.ligi].reverse().find((l) => l.kluby.length)!; const id = stworzWlasnyKlub(s, { nazwa: `LKS Kreator ${i}`, skrot: "KRE", miasto: s.kluby[od.kluby[0]].miasto, rokZalozenia: 2026, barwy: ["#7a1fa2", "#ffd400"], stadion: "", pojemnosc: 400, wlasciciel: "stowarzyszenie", budzet: "sredni", zastepujeId: od.kluby[0], dolacz: ligaOtwarta(od.nazwa), akademia: 1 } as never);
      const k = s.kluby[id]; s.mojKlub = id; zapewnijPrzynaleznosc(s); /* jak przy starcie kariery */ opaska(s, id, `${sc.id} / kreator`); licz("kreator");
      if (strojMeczu(s as never, null as never, id, { bezEdycji: true }).herb !== uriHerbuGenerowanego(k as never)) zle(`${sc.id}: klub z kreatora bez pliku — na opasce inny herb niż w menu`);
      const plik = "data:image/png;base64,iVBORw0KGgo="; k.herbWlasny = plik; if (strojMeczu(s as never, null as never, id, { bezEdycji: true }).opaski(true)?.kapitan?.znaki?.herb?.uri !== plik) zle(`${sc.id}: własny plik herbu nie trafił na opaskę`); licz("kreator z plikiem herbu"); delete k.herbWlasny;
      const lig = [...s.ligi].sort((a, b) => b.poziom - a.poziom).filter((l) => l.poziom < k.poziom && l.kluby.length); let poprz = s.ligi.find((l) => l.kluby.includes(id))!;
      for (const l of lig) { poprz.kluby = poprz.kluby.filter((x) => x !== id); const sasiad = l.kluby[0]; l.kluby.push(id); k.poziom = l.poziom; poprz = l;
        const a = opaska(s, id, `${sc.id} / kreator w ${l.nazwa}`), b = opaska(s, sasiad, `${l.nazwa} / ${s.kluby[sasiad].nazwa}`); licz("kreator po awansie"); if (a !== b) zle(`${sc.id}: kreator po awansie do „${l.nazwa}” ma inny znak (${a?.slice(-40)}, woj. ${wojZwiazkuKlubu(s as never, id)}) niż ${s.kluby[sasiad].nazwa} (${b?.slice(-40)}, woj. ${wojZwiazkuKlubu(s as never, sasiad)})`); }
      poprz.kluby = poprz.kluby.filter((x) => x !== id); od.kluby.push(id); k.poziom = od.poziom; }
    // nowy klub świata gry (co sezon w najniższej lidze, z puli miejscowości) — bez pliku herbu; struktura klubu jak w sezon.wprowadzKlub
    { const ost = s.ligi.length - 1 - [...s.ligi].reverse().findIndex((l) => l.kluby.length), wz = s.kluby[s.ligi[ost].kluby[0]];
      const id = zalozKlubZPuli(s, ost, (st, d, poziom) => { const nid = `nowy-${i}`; st.kluby[nid] = { ...wz, herb: undefined, herbWlasny: undefined, barwyWlasne: undefined, przynaleznosc: undefined, rezerwaDla: undefined, wlasny: undefined, ...d, id: nid, poziom, zawodnicy: [], juniorzy: [] } as never; return nid; });
      if (id) { if (!s.ligi[ost].kluby.includes(id)) s.ligi[ost].kluby.push(id); const a = opaska(s, id, `${sc.id} / nowy klub ${s.kluby[id].nazwa}`), b = opaska(s, s.ligi[ost].kluby[0], s.kluby[s.ligi[ost].kluby[0]].nazwa); licz("nowe kluby"); if (a !== b) zle(`nowy klub ${s.kluby[id].nazwa}: znak inny niż u sąsiadów z ${s.ligi[ost].nazwa}`); } }
    // mecz juniorów na żywo: znak rozgrywek juniorskich (CLJ — PZPN, reszta — ZPN klubu), nigdy liga seniorów
    { const lC = [...s.ligi].filter((l) => l.poziom >= 5 && l.kluby.length)[0]; const kl = lC?.kluby.find((x) => wojZwiazkuKlubu(s as never, x));
      for (const kj of [s.ligi[0].kluby[0], kl]) if (kj) for (const kat of ["U-19", "U-17"]) for (const [liga, puchar] of [[`Centralna Liga Juniorów ${kat}`], [`Makroregionalna Liga Juniorów ${kat}`], [`I Liga Okręgowa Juniorów ${kat}`], [`I Liga Okręgowa Juniorów ${kat}`, `Puchar ZPN Juniorów ${kat}`]] as [string, string?][]) {
        const zn = opaska(s, kj, `juniorzy ${s.kluby[kj].nazwa} / ${puchar ?? liga}`, { juniorzy: { liga, poziom: 5, puchar } }) ?? ""; licz("juniorzy");
        const dobry = /^Centralna/.test(liga) && !puchar ? /pzpn|^data:/i.test(zn) : /zpn_|puchar_/.test(zn); if (!dobry) zle(`juniorzy ${s.kluby[kj].nazwa} / ${puchar ?? liga}: znak ${zn.slice(0, 80)}`); } }
    const wojS = s.ligi.flatMap((l) => (l.poziom >= 5 ? l.kluby : [])).map((x) => wojZwiazkuKlubu(s as never, x)).find(Boolean);
    if (wojS && !znane.has(`fp|${wojS}`)) { znane.add(`fp|${wojS}`); woj.add(wojS);
      for (const kod of ["fEkstra", "fI", "fII", "fZPN", "fLato", "pEkstra", "pI", "pAmator"]) { let L; try { L = ligaFP(s, kod, s.sezon, wojS); } catch { continue; } if (!L?.druzyny?.length) continue;
        for (const d of L.druzyny) { const pr = naszywkiProjektu(naszywkiFP(s, L, d.nazwa)); const o = opaskaHali({ dyscyplina: L.dysc === "plaza" ? "plaza" : "futsal", druzyna: { id: d.nazwa, nazwa: d.nazwa }, barwy: barwyKlubu(d.nazwa), naszywki: pr, herb: uriHerbuGenerowanego({ id: d.nazwa, nazwa: d.nazwa, miasto: d.miasto } as never) });
          licz(L.dysc === "plaza" ? "plaża" : "futsal"); const kto = `${L.nazwa} / ${d.nazwa}`; if (!o || o.napis !== "C") { zle(`${kto}: brak opaski`); continue; }
          if (!(o.tlo ?? [o.kolor]).every((x) => HEX.test(x))) zle(`${kto}: barwy ${o.tlo?.join("/") ?? o.kolor}`); if (!o.znaki?.herb?.uri) zle(`${kto}: opaska bez herbu`);
          if (!o.znaki?.znakR?.uri || o.znaki.znakR.uri !== pr.prawy[0]?.uri) zle(`${kto}: znak opaski ${o.znaki?.znakR ? "inny niż na rękawie" : "brak"}`); } } }
  }
  process.stdout.write("@@" + JSON.stringify({ ile, woj: [...woj], bledy } satisfies Wynik), () => process.exit(0));
})().catch((e) => { console.error("BŁĄD", e?.stack ?? e); process.exit(1); });
