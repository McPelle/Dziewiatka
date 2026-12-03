// Tester „studia sędziów” — CAŁY SEZON w każdym województwie (npx tsx scripts/sedziowie/tester.ts [opcje])
//   --region <fragment nazwy ścieżki>   (domyślnie: po jednej ścieżce z każdego województwa)
//   --kolejki <n>                       ile kolejek sprawdzić (domyślnie: cały sezon — najdłuższy terminarz)
//   --pokaz <n>                         ile meczów wypisać przykładowo (domyślnie 6)
//   --cicho                             tylko kontrole
// Kontrole: każdy mecz każdej ligi (Ekstraklasa → klasa B/C) ma obsadę zgodną z zasadami rozgrywek (zasady.ts: liczba i funkcje),
// nikt nie sędziuje dwóch meczów tego samego dnia, neutralność (szczebel centralny — sędzia główny spoza ZPN obu drużyn),
// determinizm (kopia stanu → te same obsady), unikalne DNA kadry i zapewnijDna, Puchar Polski (każda runda) i puchar ZPN,
// stroje (kontrast z koszulkami obu drużyn i bramkarzy), ryczałty, UEFA (neutralność, zespół z jednej federacji, VAR wg rozgrywek),
// delegacje polskich sędziów UEFA (wiadomości).
import { nowaGra, PAUZA } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { zapewnijDna } from "../../src/engine/dna";
import type { StanGry } from "../../src/engine/types";
import {
  aktywni, kadraSedziow, przydzialKolejki, obsadaNaMecz, zpnKlubu, skladObsady, rundaPP, obsadaUefa, fazaUefa, varWMeczuUefa,
  delegacjePolakow, terminyLM, ryczaltMeczu, kosztObsady, zapowiedzObsady, KOMPLETY_UEFA, type ObsadaMeczu, type RozgrywkiUefa,
} from "../../src/engine/generatorSedziow";
import { wczytajRealnychZpn } from "../../src/engine/generatorSedziow/realniZpn";
import { wczytajSedziowUefa } from "../../src/engine/generatorSedziow/uefa";
import { PROG_KONTRASTU, roznica } from "../../src/engine/generatorSedziow/stroje";
import { KS_PZPN } from "../../src/data/sedziowieKs";
import { EURO_WSZYSTKIE } from "../../src/data/europa-kluby";
import { dobierzStroje } from "../../src/ui/strojeDane";
import { zKompletemSedziow } from "../../src/ui/three/strojSedziego3d";

console.warn = () => {};
const arg = (n: string, d?: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] ?? "" : d; };
const cicho = process.argv.includes("--cicho");
const ilePokaz = Number(arg("pokaz", "6"));
const filtr = arg("region");
const sciezki = filtr ? SCIEZKI.filter((s) => s.nazwa.toLowerCase().includes(filtr.toLowerCase()))
  : [...new Map(SCIEZKI.map((s) => [s.nazwa.split(" — ")[0], s])).values()];
const bledy: string[] = [];
const uwagi = new Map<string, number>();
const uwaga = (t: string) => uwagi.set(t, (uwagi.get(t) ?? 0) + 1);
const pelne = (o: { imie: string; nazwisko: string }) => `${o.imie} ${o.nazwisko}`;
const zpnKs = new Map<string, string>();
for (const l of Object.values(KS_PZPN)) for (const r of Object.values(l)) for (const x of r) if (x.zpn) zpnKs.set(pelne(x), x.zpn);
const ZPN_MIAN: Record<string, string> = {};

function sprawdzObsade(s: StanGry, ob: ObsadaMeczu, d: string, g: string, gdzie: string) {
  const sk = ob.sklad;
  const nAs = ob.asystenci.length;
  if (ob.spoleczni) { if (!sk.mozliwiKlubowi) bledy.push(`${gdzie}: asystenci klubowi tam, gdzie zasady ich nie przewidują`); if (nAs) bledy.push(`${gdzie}: klubowi i związkowi naraz`); if (!ob.klubowi) bledy.push(`${gdzie}: brak klubów asystentów klubowych`); }
  else if (nAs !== 2) bledy.push(`${gdzie}: ${nAs} asystentów (zasady: 2 — art. 6 pkt 10 Postanowień PZPN)`);
  if (!!ob.techniczny !== sk.techniczny) bledy.push(`${gdzie}: techniczny ${ob.techniczny ? "jest" : "brak"}, zasady: ${sk.techniczny ? "jest" : "brak"} (${sk.zrodlo})`);
  if (!!ob.varSedzia !== sk.var || !!ob.avarSedzia !== sk.avar) bledy.push(`${gdzie}: VAR/AVAR niezgodne z zasadami`);
  const ludzie = [ob.glowny, ...ob.asystenci, ob.techniczny, ob.varSedzia, ob.avarSedzia].filter(Boolean).map((x) => pelne(x!));
  if (new Set(ludzie).size !== ludzie.length) bledy.push(`${gdzie}: ta sama osoba w dwóch funkcjach`);
  if (/undefined|NaN/.test(JSON.stringify(ob.wynik))) bledy.push(`${gdzie}: puste pole w obsadzie`);
  // neutralność: szczebel centralny (i III liga) — główny spoza ZPN obu drużyn (gdy wiadomo, skąd jest)
  if (ob.poziom <= 4 && ob.glowny.real && !ob.glowny.gen) {
    const z = zpnKs.get(pelne(ob.glowny)); const zz = [zpnKlubu(s.kluby[d]), zpnKlubu(s.kluby[g])].map((k) => (k ? ZPN_MIAN[k] : undefined));
    if (z && zz.includes(z)) uwaga(`neutralność: główny z ZPN jednej z drużyn (brak wolnych spoza — dopuszczone awaryjnie)`);
  }
  return ludzie;
}

void (async () => {
  await wczytajRealnychZpn(); await wczytajSedziowUefa();
  const { ZPN } = await import("../../src/engine/zpn");
  for (const z of Object.values(ZPN as Record<string, { kod: string; mian: string }>)) ZPN_MIAN[z.kod] = z.mian;
  let pokazane = 0, meczow = 0, kontrastBrak = 0, koszt = 0;
  const statSzczebli = new Map<string, { m: number; kl: number; t: number; v: number }>();
  for (const sc of sciezki) {
    const s = nowaGra("Tester", sc);
    const dol = s.ligi[s.ligi.length - 1];
    rozpocznijKariere(s, dol.kluby[1] ?? dol.kluby[0]);
    const k = kadraSedziow(s);
    // DNA
    const dna = new Set<number>(); for (const o of Object.values(k.osoby)) { if (dna.has(o.dna)) bledy.push(`${sc.nazwa}: powtórzone DNA ${pelne(o)}`); dna.add(o.dna); }
    const przed = JSON.stringify(Object.values(k.osoby).map((o) => o.dna)); zapewnijDna(s as never);
    if (przed !== JSON.stringify(Object.values(kadraSedziow(s).osoby).map((o) => o.dna))) bledy.push(`${sc.nazwa}: zapewnijDna zmieniło DNA sędziów`);
    const realnych = aktywni(k).filter((o) => o.real != null).length;
    const n = Number(arg("kolejki", String(Math.max(...s.ligi.map((l) => l.terminarz.length)))));
    for (let r = 0; r < n; r++) {
      const mapa = przydzialKolejki(s, r);
      const kopia = JSON.parse(JSON.stringify(s)) as StanGry;
      const mapa2 = przydzialKolejki(kopia, r);
      const dni = new Map<number, Map<string, string>>();
      for (const liga of s.ligi) for (const [d, g] of liga.terminarz[r] ?? []) {
        if (d === PAUZA || g === PAUZA || !s.kluby[d] || !s.kluby[g]) continue;
        meczow++;
        const gdzie = `${sc.nazwa.split(" — ")[0]} / ${liga.nazwa} K${r + 1} ${s.kluby[d].nazwa}–${s.kluby[g].nazwa}`;
        const ob = mapa.get(`${d}|${g}`);
        if (!ob) { bledy.push(`${gdzie}: brak obsady`); continue; }
        if (JSON.stringify(ob.wynik) !== JSON.stringify(mapa2.get(`${d}|${g}`)?.wynik)) bledy.push(`${gdzie}: obsada niedeterministyczna`);
        const ludzie = sprawdzObsade(s, ob, d, g, gdzie);
        const dz = dni.get(ob.dzien) ?? dni.set(ob.dzien, new Map()).get(ob.dzien)!;
        for (const l of ludzie) { const juz = dz.get(l); if (juz) bledy.push(`${gdzie}: ${l} już sędziuje tego dnia (${juz})`); dz.set(l, gdzie); }
        const st = statSzczebli.get(ob.szczebel) ?? { m: 0, kl: 0, t: 0, v: 0 }; st.m++; if (ob.spoleczni) st.kl++; if (ob.techniczny) st.t++; if (ob.varSedzia) st.v++; statSzczebli.set(ob.szczebel, st);
        const ry = ryczaltMeczu(ob.szczebel, { zpn: zpnKlubu(s.kluby[d]) });
        koszt += kosztObsady(ry, { asystenciZwiazkowi: ob.spoleczni ? 0 : 2, techniczny: !!ob.techniczny, var: !!ob.varSedzia, avar: !!ob.avarSedzia, obserwator: !!ry.obserwator });
        if (r === 0) { // stroje: kontrast sędziów z obiema drużynami i bramkarzami
          const stj = zKompletemSedziow(dobierzStroje(s.kluby[d], s.kluby[g], "dom"), liga.nazwa, liga.poziom);
          const min = Math.min(...[stj.dom.pole, stj.gosc.pole, stj.dom.br, stj.gosc.br].map((x) => roznica(stj.sedzia.baza, x.baza)));
          if (min < PROG_KONTRASTU) kontrastBrak++;
        }
        if (!cicho && pokazane < ilePokaz && (r === 0) && (liga === s.ligi[0] || liga === dol || liga.poziom === 4 || liga.poziom === 6)) {
          pokazane++;
          console.log(`\n▶ ${gdzie} [${ob.szczebel}, dzień ${ob.dzien}]`);
          console.log(`  ${ob.wynik.glowny} · as.: ${ob.wynik.asystenci.join(", ") || `klubowi (${ob.klubowi?.join(", ")})`}${ob.wynik.techniczny ? ` · T: ${ob.wynik.techniczny}` : ""}${ob.wynik.varSedzia ? ` · VAR: ${ob.wynik.varSedzia} · AVAR: ${ob.wynik.avarSedzia}` : ""}`);
          console.log(`  ${zapowiedzObsady(s, d, g)}`);
        }
      }
    }
    // Puchar Polski (każda runda) i puchar ZPN: skład wg zasad
    const ek = s.ligi[0]; const para = ek.terminarz[0].find(([d, g]) => d !== PAUZA && g !== PAUZA)!;
    for (const runda of ["Runda wstępna", "I runda", "1/16 finału", "1/8 finału", "Ćwierćfinał", "Półfinał", "Finał", "Superpuchar Polski"]) {
      const ob = obsadaNaMecz(s, para[0], para[1], { puchar: "polski", runda });
      const sk = skladObsady(ob.szczebel, "polski", rundaPP(runda));
      if (!!ob.techniczny !== sk.techniczny || !!ob.varSedzia !== sk.var || ob.asystenci.length !== 2) bledy.push(`${sc.nazwa}: PP ${runda} — skład niezgodny z zał. 6 Konwencji`);
    }
    const pz = dol.terminarz[0].find(([d, g]) => d !== PAUZA && g !== PAUZA);
    if (pz) { const ob = obsadaNaMecz(s, pz[0], pz[1], { puchar: "woj", runda: "I runda" }); if (ob.techniczny || ob.varSedzia) bledy.push(`${sc.nazwa}: puchar ZPN z technicznym/VAR`); }
    if (!cicho) console.log(`  ${sc.nazwa.split(" — ")[0].padEnd(22)} kadra ${aktywni(k).length} (prawdziwych z list kolegium: ${realnych}), ${n} kolejek`);
  }
  // ——— UEFA ———
  const rozg: RozgrywkiUefa[] = ["LM", "LE", "LK"];
  const etapy = ["2. runda eliminacji", "Runda play-off eliminacji", "Faza ligowa", "Runda play-off fazy pucharowej", "1/8 finału", "Półfinał", "FINAŁ"];
  let uefaN = 0, gen = 0;
  for (let i = 0; i < 600; i++) {
    const r = rozg[i % 3], et = etapy[i % etapy.length];
    const a = EURO_WSZYSTKIE[(i * 7) % EURO_WSZYSTKIE.length], b = EURO_WSZYSTKIE[(i * 13 + 5) % EURO_WSZYSTKIE.length];
    if (a.kraj === b.kraj) continue;
    const ob = obsadaUefa({ rozgrywki: r, etap: et, krajDom: a.kraj, krajGosc: b.kraj, klucz: `t${i}` });
    if (!ob) { bledy.push("UEFA: listy niewczytane"); break; }
    uefaN++;
    const zespol = [ob.glowny, ...ob.asystenci, ob.czwarty, ob.varSedzia, ob.avarSedzia].filter(Boolean) as { kraj: string; real: boolean; imie: string; nazwisko: string }[];
    if (zespol.some((x) => x.kraj === a.kraj || x.kraj === b.kraj)) bledy.push(`UEFA ${r} ${et}: ${a.nazwa}–${b.nazwa} — sędzia z kraju drużyny`);
    if (zespol.some((x) => x.kraj !== ob.kraj)) bledy.push(`UEFA ${r} ${et}: zespół z różnych federacji`);
    if (new Set(zespol.map(pelne)).size !== zespol.length) bledy.push(`UEFA ${r} ${et}: ta sama osoba dwa razy w zespole`);
    if (ob.var !== varWMeczuUefa(r, fazaUefa(et))) bledy.push(`UEFA ${r} ${et}: VAR niezgodny z zasadą`);
    if (fazaUefa(et) === "final" && r === "LM" && ob.glowny.kat !== "Elite") bledy.push(`UEFA finał LM bez sędziego Elite`);
    gen += zespol.filter((x) => !x.real).length;
    if (!cicho && i < 3) console.log(`\n🌍 ${r} ${et}: ${a.nazwa} – ${b.nazwa}\n  ${ob.wynik.glowny} · ${ob.wynik.asystenci.join(", ")} · 4.: ${ob.wynik.techniczny}${ob.wynik.varSedzia ? ` · VAR: ${ob.wynik.varSedzia}` : ""}`);
  }
  if (KOMPLETY_UEFA.some((x) => x.spodenki !== "#101010" || x.getry !== x.baza)) bledy.push("stroje UEFA: spodenki czarne i getry w kolorze koszulki");
  // delegacje Polaków
  const del = terminyLM(2026).flatMap(([d, e]) => delegacjePolakow(2026, d, e));
  if (!del.length) bledy.push("brak delegacji polskich sędziów UEFA w sezonie");
  if (!cicho) { console.log(`\n📰 Delegacje Polaków w sezonie 2026/27: ${del.length}, np.:`); for (const t of del.slice(0, 3)) console.log(`  ${t}`); }
  // smaczki (smaczki.ts) i krytyka sędziego (kary.ts)
  {
    const { smaczkiPoMeczu, limitWieku } = await import("../../src/engine/generatorSedziow/smaczki");
    const { ostroscKrytyki } = await import("../../src/engine/generatorSedziow/kary");
    const { rozliczSezonSedziow } = await import("../../src/engine/generatorSedziow/cykl");
    if (ostroscKrytyki("Sędzia", "Skandaliczna decyzja, wypaczyła mecz!") !== 2) bledy.push("krytyka: ostra wypowiedź o sędzi nie rozpoznana");
    if (ostroscKrytyki(undefined, "Zagraliśmy słabo w drugiej połowie.") !== 0) bledy.push("krytyka: neutralna wypowiedź uznana za krytykę");
    if (limitWieku({ klasa: "3liga", rola: "asystent" }) !== 45) bledy.push("limit wieku III ligi ≠ 45 (§ 41 Konwencji)");
    const sc = sciezki.find((x) => x) ?? SCIEZKI[0];
    const s = nowaGra("Tester", sc); const dol = s.ligi[s.ligi.length - 1]; rozpocznijKariere(s, dol.kluby[1] ?? dol.kluby[0]);
    const k = kadraSedziow(s); const gen = aktywni(k).filter((o) => o.real == null);
    const o = gen.find((x) => x.klasa !== "B");
    if (o) {
      o.hist = [{ s: s.sezon - 1, k: o.klasa, sr: 8.4, m: 12, d: "awans" }]; o.odSezonu = s.sezon; o.oc = undefined;
      const przed = s.wiadomosci.length;
      smaczkiPoMeczu(s, { dom: s.mojKlub, gosc: s.mojKlub, gd: 1, gg: 0, sedzia: { glowny: pelne(o), asystenci: [] } } as never, 0, { ocena: 8.6, uwagi: ["test"], etykieta: "bardzo dobra", real: false, obserwator: "Jan Testowy" }, o);
      const nowe = s.wiadomosci.slice(0, s.wiadomosci.length - przed).map((x) => x.tekst);
      if (!nowe.some((t) => t.includes("Debiut"))) bledy.push("smaczki: brak debiutu po awansie");
      if (!nowe.some((t) => t.includes("Ocena obserwatora"))) bledy.push("smaczki: brak oceny obserwatora");
      const p2 = s.wiadomosci.length; o.oc = [8.3, 1];
      smaczkiPoMeczu(s, { dom: s.mojKlub, gosc: s.mojKlub, gd: 1, gg: 0, sedzia: { glowny: pelne(o), asystenci: [] } } as never, 1, { ocena: 8.3, uwagi: [], etykieta: "dobra", real: false }, o);
      if (s.wiadomosci.slice(0, s.wiadomosci.length - p2).some((x) => x.tekst.includes("Ocena obserwatora"))) bledy.push("smaczki: przeciętna ocena bez kontrowersji trafiła do skrzynki");
    }
    const realni = new Set(aktywni(k).filter((x) => x.real != null).map(pelne));
    const przed = s.wiadomosci.length; rozliczSezonSedziow(s);
    const nowe = s.wiadomosci.slice(0, s.wiadomosci.length - przed).map((x) => x.tekst);
    if (!nowe.some((t) => t.includes("test kondycyjny wg FIFA"))) bledy.push("smaczki: brak komunikatu egzaminów");
    for (const t of nowe.filter((x) => x.startsWith("🏃"))) for (const r of realni) if (t.includes(r)) bledy.push(`smaczki: prawdziwa osoba w wynikach egzaminów (${r})`);
    for (const x of aktywni(k)) { const lw = limitWieku(x, k.zpn); if (x.real == null && x.odSezonu <= s.sezon && lw != null && s.sezon - x.rokUr >= lw) bledy.push(`limit wieku: ${pelne(x)} (${s.sezon - x.rokUr} l.) nadal w kadrze`); }
    if (!cicho) console.log(`\n🎭 Smaczki — przykłady:\n${nowe.slice(0, 3).map((t) => "  " + t.slice(0, 220)).join("\n")}`);
  }
  // podsumowanie
  console.log(`\nMeczów ligowych sprawdzonych: ${meczow}; UEFA: ${uefaN} (osób generowanych w zespołach: ${gen}); koszt ryczałtów (wszystkie ligi): ${Math.round(koszt).toLocaleString("pl-PL")} zł; stroje bez pełnego kontrastu (1. kolejka): ${kontrastBrak}`);
  for (const [sz, st] of statSzczebli) console.log(`  ${sz.padEnd(12)} meczów ${String(st.m).padStart(6)} · z asystentami klubowymi ${(100 * st.kl / st.m).toFixed(0)}% · z technicznym ${(100 * st.t / st.m).toFixed(0)}% · z VAR ${(100 * st.v / st.m).toFixed(0)}%`);
  for (const [t, n] of uwagi) console.log(`  ⚠ ${t}: ${n}×`);
  console.log(bledy.length ? `\n❌ BŁĘDY (${bledy.length}):\n${[...new Set(bledy)].slice(0, 40).map((b) => "  • " + b).join("\n")}` : "\n✅ Kontrole OK");
  process.exit(bledy.length ? 1 : 0);
})();
