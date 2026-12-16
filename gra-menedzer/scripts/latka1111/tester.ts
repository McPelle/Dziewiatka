// Tester łatki 1.11.1 (silnik meczu 3D cz. 4: mechanika gry). Bez przeglądarki i bez builda — te same moduły co Mecz3D:
//  (a) DETERMINIZM — dwa przebiegi tego samego meczu (to samo ziarno) dają identyczny plan minut i ruch na boisku; warstwa 3D
//      nie woła Math.random i nie zmienia wyniku ani statystyk symulacji (mecz z widokiem = mecz bez widoku);
//  (b) ZGODNOŚĆ Z SYMULACJĄ na N meczach (domyślnie 200) wszystkich szczebli: strzały, gole i faule pokazane w 3D = przyrost
//      statystyk silnika w każdej minucie, faule i kartki tylko z symulacji, każdy strzał odegrany fizyką: gol wpada do bramki,
//      obrona / strzał obok nie wpadają, słupek trafia w obramowanie;
//  (c) FIZYKA — piłka nigdy pod murawą ani za siatką, wiarygodne prędkości (strzał, podanie), wiatr, mróz, deszcz, rykoszet;
//  (d) TAKTYKA — wysoka linia obrony → obrońcy wyżej niż przy niskiej; wysoki pressing → więcej odbiorów pressingiem na połowie
//      rywala; profil taktyki nie zależy od tego, kto ogląda (kariera menedżera i zawodnika);
//  (e) KOSZT JS na klatkę — logika ustawienia 1.11.1 vs dawna (blok + jeden pressujący + bramkarz) w Node.
//   npx tsx scripts/latka1111/tester.ts [--mecze 200] [--szybko]
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import { performance } from "node:perf_hooks";
import { nowaGra } from "../../src/engine/swiat";
import { krokMinuty, rozpocznijMeczNaZywo, type MeczLive, type PunktAkcji } from "../../src/engine/meczNaZywo";
import { FORMACJE_SLOTY, przydzielSloty } from "../../src/engine/mecz";
import type { StanGry } from "../../src/engine/types";
import { SLOT_XY } from "../../src/ui/three/mechanika/formacja";
import { migawka, planMinuty, roznica, type PlanMinuty } from "../../src/ui/three/mechanika/plan";
import { profilTaktyki, profilZUstawien, type ProfilTaktyki } from "../../src/ui/three/mechanika/taktyka";
import { nowyUstawiacz, type CelUstawienia, type ZawodnikUkladu, type Sd } from "../../src/ui/three/mechanika/ustawienie";
import { ustawienieBramkarza, wyjscieDoDosrodkowania } from "../../src/ui/three/mechanika/bramkarz";
import { parametryMurawy, rykoszet, R_PILKI, WolnaPilka, type WarunkiMurawy } from "../../src/ui/three/fizykaPilki";
import { glebokoscZBloku, szerokoscZBloku } from "../../src/ui/three/silnikSymulacja3d";
import { Boisko, lot, nowyPomiar, type Pomiar } from "./boisko";

const arg = process.argv.slice(2);
const opt = (n: string, d: number) => { const i = arg.indexOf(`--${n}`); return i >= 0 ? Number(arg[i + 1]) : d; };
const SZYBKO = arg.includes("--szybko"), N = opt("mecze", SZYBKO ? 40 : 200);
const log = console.log; const cisza = () => { console.log = () => {}; console.warn = () => {}; }; const glos = () => { console.log = log; };
let bledy = 0, ok = 0;
const spr = (w: boolean, t: string) => { if (w) ok++; else { bledy++; log(`✘ ${t}`); } };
const sdKlubu = (m: MeczLive, kl: string): Sd => (kl === m.dom.klubId ? "dom" : "gosc");

function uklad(s: StanGry, m: MeczLive): ZawodnikUkladu[] {
  const out: ZawodnikUkladu[] = [];
  for (const [zz, sd] of [[m.dom, "dom"], [m.gosc, "gosc"]] as const) {
    const r0 = przydzielSloty(s, zz.naBoisku, FORMACJE_SLOTY[zz.formacja] ? zz.formacja : "4-4-2").filter((r) => r.id).map((r) => { const [d, l] = SLOT_XY[r.slot] ?? [50, 50]; return { id: r.id!, sd, d, l, br: r.slot === "BR" } as ZawodnikUkladu; });
    if (r0.length && !r0.some((x) => x.br)) { const z = r0.slice().sort((a, b) => a.d - b.d)[0]; z.br = true; z.d = 3; z.l = 50; }
    out.push(...r0);
  }
  return out;
}
const wejscie = (s: StanGry, m: MeczLive, sek: readonly PunktAkcji[], d: ReturnType<typeof roznica>, kartki: MeczLive["kartki"], prof: Record<Sd, ProfilTaktyki>, poprzZd?: string) => {
  const strona = new Map<string, Sd>(); for (const id of m.dom.naBoisku) strona.set(id, "dom"); for (const id of m.gosc.naBoisku) strona.set(id, "gosc");
  for (const k of kartki) if (!strona.has(k.id)) strona.set(k.id, sdKlubu(m, k.klubId)); // czerwona: zawodnik już zszedł z listy
  return { klucz: `${m.dom.klubId}|${m.gosc.klubId}|${m.sekwencjaKonca?.polowa ?? m.polowa}|${m.min}`, sek, sd: (id?: string) => (id ? strona.get(id) : undefined), br: (id?: string) => !!id && s.zawodnicy[id]?.poz === "BR",
    delta: d, kartki: kartki.map((k) => ({ id: k.id, sd: sdKlubu(m, k.klubId), typ: k.typ, opis: k.opis })), profil: prof, poprzZd };
};

interface StatyZgodnosci { minuty: number; strzSim: number; strz3D: number; goleSim: number; gole3D: number; fauleSim: number; faule3D: number; fauleWidoczne: number; kartki: number; kartkiZFaulem: number;
  nieStrz: number; nieGol: number; nieFaul: number; strzaly: number; golWpada: number; golMeczy: number; obronaWpada: number; obokWpada: number; slupekKontakt: number; slupki: number;
  podMurawa: number; przezSiatke: number; diag?: number; diagS?: number; diagV?: number; vStrzMin: number; vStrzMax: number; vPodMax: number; loty: number; pojedynki: Record<string, number>; upadkiBezFaulu: number; gk: Record<string, number>; uwagi: number; wiatrDryf: number[] }
const nowe = (): StatyZgodnosci => ({ minuty: 0, strzSim: 0, strz3D: 0, goleSim: 0, gole3D: 0, fauleSim: 0, faule3D: 0, fauleWidoczne: 0, kartki: 0, kartkiZFaulem: 0, nieStrz: 0, nieGol: 0, nieFaul: 0, strzaly: 0, golWpada: 0, golMeczy: 0, obronaWpada: 0, obokWpada: 0, slupekKontakt: 0, slupki: 0, podMurawa: 0, przezSiatke: 0, vStrzMin: 99, vStrzMax: 0, vPodMax: 0, loty: 0, pojedynki: {}, upadkiBezFaulu: 0, gk: {}, uwagi: 0, wiatrDryf: [] });

const WARUNKI: [string, WarunkiMurawy][] = [["sucho", {}], ["deszcz", { mokro: true }], ["mróz", { mroz: true }], ["śnieg", { snieg: true }], ["wiatr 8 m/s", { wiatr: { x: 8, z: 2 } }], ["sztuczna", { sztuczna: true }]];
const fizW = WARUNKI.map(([, w]) => ({ f: parametryMurawy(w), wolna: new WolnaPilka(105, w) }));

/** Rozgrywa mecz minuta po minucie; dla każdej minuty plan 3D (i opcjonalnie boisko + fizyka). */
function rozegraj(s: StanGry, d: string, g: string, o: { st?: StatyZgodnosci; boisko?: boolean; fizyka?: number; pm?: Pomiar; prof?: Record<Sd, ProfilTaktyki>; plany?: PlanMinuty[]; widok?: boolean }) {
  const m = rozpocznijMeczNaZywo(s, d, g);
  let mig = migawka(m), poprzZd: string | undefined, bo: Boisko | undefined, ukl = "";
  const mr = Math.random; let losowania = 0;
  for (let n = 0; !m.koniec && n < 400; n++) {
    krokMinuty(s, m);
    if (m.karne) { mig = migawka(m); continue; } // seria rzutów karnych — osobna scena (karne nie wchodzą do statystyk meczu)
    if (o.widok === false) continue;
    Math.random = () => { losowania++; return mr(); }; // warstwa 3D nie może losować ze strumienia silnika
    const sek = m.sekwencjaKonca?.sek ?? m.sekwencja, mig2 = migawka(m), dl = roznica(mig, mig2), kartki = m.kartki.slice(mig.kartki); mig = mig2;
    const prof = o.prof ?? { dom: profilTaktyki(s, m, "dom"), gosc: profilTaktyki(s, m, "gosc") };
    const w = wejscie(s, m, sek, dl, kartki, prof, poprzZd), plan = planMinuty(w); poprzZd = sek[sek.length - 1]?.zdarzenie;
    o.plany?.push(plan);
    const st = o.st;
    if (st) {
      st.minuty++; st.strzSim += dl.strz[0] + dl.strz[1]; st.strz3D += plan.strzaly[0] + plan.strzaly[1]; st.goleSim += dl.gole[0] + dl.gole[1]; st.gole3D += plan.gole[0] + plan.gole[1];
      st.fauleSim += dl.faule[0] + dl.faule[1]; st.faule3D += plan.faulyLiczone[0] + plan.faulyLiczone[1]; st.fauleWidoczne += plan.faule.length; st.uwagi += plan.uwagi.length;
      if (plan.strzaly[0] !== dl.strz[0] || plan.strzaly[1] !== dl.strz[1]) { st.nieStrz++; if (st.nieStrz <= 3) log(`  ! strzały ${m.min}': sim ${dl.strz} 3D ${plan.strzaly} — ${sek.map((p) => `${p.zdarzenie ?? "-"}@${p.x.toFixed(0)}`).join(",")}`); }
      if (plan.gole[0] !== dl.gole[0] || plan.gole[1] !== dl.gole[1]) { st.nieGol++; if (st.nieGol <= 3) log(`  ! gole ${m.min}': sim ${dl.gole} 3D ${plan.gole}`); }
      if (plan.faulyLiczone[0] !== dl.faule[0] || plan.faulyLiczone[1] !== dl.faule[1]) st.nieFaul++;
      for (const k of kartki) { st.kartki++; if (plan.faule.some((f) => f.sprawca === k.id && f.kartka === k.typ) || !/faul|wejści|brutal|przerwani|uderzeni/i.test(k.opis)) st.kartkiZFaulem++; }
      for (const f of plan.faule) if (!["wolny", "karny", "kartka", "licznik"].includes(f.zrodlo)) st.upadkiBezFaulu++;
      for (const od of plan.odcinki) { if (od.pojedynek) { st.pojedynki[od.pojedynek.rodzaj] = (st.pojedynki[od.pojedynek.rodzaj] ?? 0) + 1; if (od.pojedynek.upadek) st.upadkiBezFaulu++; }
        const b = od.bramkarz; if (b?.dosr) st.gk[`dośr.:${b.dosr}`] = (st.gk[`dośr.:${b.dosr}`] ?? 0) + 1; if (b?.wzn) st.gk[`wzn.:${b.wzn}`] = (st.gk[`wzn.:${b.wzn}`] ?? 0) + 1; }
      // fizyka strzałów (i części podań)
      if (o.fizyka !== undefined) {
        const F = fizW[o.fizyka % fizW.length];
        for (const od of plan.odcinki) {
          const a = sek[od.i - 1], b = sek[od.i]; if (!a || !b) continue;
          const strzal = !!od.strzal; if (!strzal && (od.i % 3 !== 0)) continue; // podania: co trzecie (koszt testu)
          if (od.rodzaj === "wznowienie" && a.x > 3 && a.x < 97 && false) continue;
          const wyn = od.strzal?.wynik, doBramki = strzal && (wyn === "gol" || wyn === "slupek" || wyn === "obok" || wyn === "spalony");
          const r = lot(a, b, { strzal, gol: wyn === "gol", doBramki, jitter: od.jitter }, F.f, F.wolna);
          st.loty++; if (r.minY < R_PILKI - 0.02) st.podMurawa++; if (r.przezSiatke) st.przezSiatke++;
          const zle = r.minY < R_PILKI - 0.02 || r.przezSiatke || (wyn === "gol" && !r.wBramce) || ((wyn === "obok" || wyn === "obrona") && r.wBramce);
          if (zle && (st.diag = (st.diag ?? 0) + 1) <= 6) log(`  ? ${WARUNKI[o.fizyka % WARUNKI.length][0]} ${od.rodzaj}/${wyn ?? "-"} a(${a.x.toFixed(1)},${a.y.toFixed(1)},h${a.h ?? 0}) b(${b.x.toFixed(1)},${b.y.toFixed(1)},h${b.h?.toFixed(2) ?? "-"},hk${b.hk?.toFixed(2) ?? "-"}) fiz ${JSON.stringify(b.fiz ?? null)} minY ${r.minY.toFixed(3)} siatka ${r.przezSiatke} wBramce ${r.wBramce} koniec ${r.koniec.toArray().map((x) => x.toFixed(2))}`);
          if (r.dryfWiatr > 0 && strzal) st.wiatrDryf.push(r.dryfWiatr);
          if (strzal) { st.strzaly++; st.vStrzMin = Math.min(st.vStrzMin, r.v0); st.vStrzMax = Math.max(st.vStrzMax, r.v0);
            if (wyn === "gol") { st.golMeczy++; if (r.wBramce) st.golWpada++; }
            if (wyn === "obrona" && r.wBramce) st.obronaWpada++;
            if (wyn === "obok" && r.wBramce) st.obokWpada++;
            if (wyn === "slupek") { st.slupki++; if (r.kontakt.has("slupek") || r.kontakt.has("poprzeczka")) st.slupekKontakt++; else if ((st.diagS = (st.diagS ?? 0) + 1) <= 4) log(`  ? słupek bez kontaktu: b(${b.x.toFixed(1)},${b.y.toFixed(2)},hk${b.hk?.toFixed(2)}) min. odl. od słupka ${r.minSlupek.toFixed(2)} kontakty ${[...r.kontakt].join("/")} koniec ${r.koniec.toArray().map((x) => x.toFixed(2))}`); } }
          else if (b.zdarzenie !== "rozny" && b.zdarzenie !== "aut") { // piłka „do chorągiewki” przy rożnym / aucie to tylko przeniesienie na miejsce wznowienia
            st.vPodMax = Math.max(st.vPodMax, r.v0); if (r.v0 > 40 && (st.diagV = (st.diagV ?? 0) + 1) <= 3) log(`  ? szybkie podanie ${r.v0.toFixed(1)} m/s ${od.rodzaj} a(${a.x.toFixed(0)},${a.y.toFixed(0)},h${a.h ?? 0}) b(${b.x.toFixed(0)},${b.y.toFixed(0)},h${b.h ?? "-"},hk${b.hk ?? "-"}) ${JSON.stringify(b.fiz ?? null)}`); }
        }
      }
    }
    if (o.boisko && o.pm) {
      const u = uklad(s, m), kl = u.map((x) => x.id).join(); if (kl !== ukl) { ukl = kl; const stary = bo; bo = new Boisko(u); if (stary) for (const [id, p] of stary.poz) if (bo.poz.has(id)) bo.poz.set(id, p); }
      bo!.minuta(sek, plan, prof, w.sd, o.pm);
    }
    Math.random = mr;
  }
  return { m, losowania };
}

function pary(s: StanGry, n: number): [string, string, number][] {
  const out: [string, string, number][] = [], L = s.ligi.length, naSz = Math.ceil(n / Math.min(9, L));
  for (let p = 1; p <= Math.min(9, L) && out.length < n; p++) { let k = 0;
    for (const kol of s.ligi[p - 1].terminarz) { for (const [d, g] of kol) { if (d === s.mojKlub || g === s.mojKlub) continue; if (k++ >= naSz || out.length >= n) break; out.push([d, g, p]); } if (k >= naSz) break; } }
  return out;
}

const fmt = (x: number, c = 2) => x.toFixed(c);
log("══ Tester łatki 1.11.1 — mechanika gry 3D ══");
ustawZiarno(1111);
cisza();
const s = nowaGra("Tester"); s.mojKlub = s.ligi[s.ligi.length - 1].kluby[0];
glos();

// ══ (a) DETERMINIZM ══
log("\n══ (a) DETERMINIZM: ten sam mecz i ziarno → ten sam przebieg 3D; widok nie zmienia symulacji ══");
{
  const [d, g] = pary(s, 1)[0];
  const raz = (widok: boolean) => { const kop = JSON.stringify([s.zawodnicy, s.kluby]); ustawZiarno(77); cisza(); const pm = nowyPomiar(), plany: PlanMinuty[] = [];
    const r = rozegraj(s, d, g, { boisko: widok, pm, plany, widok }); glos(); const z = JSON.parse(kop); s.zawodnicy = z[0]; s.kluby = z[1];
    return { pm, plany: JSON.stringify(plany), wynik: `${r.m.gd}:${r.m.gg}`, staty: JSON.stringify(r.m.staty), kartki: JSON.stringify(r.m.kartki), losowania: r.losowania }; };
  const A = raz(true), B = raz(true), C = raz(false);
  log(`  mecz ${s.kluby[d].nazwa} — ${s.kluby[g].nazwa}: ${A.wynik}, klatek boiska ${A.pm.klatki}, skrót ruchu ${A.pm.hash.toString(16)} / ${B.pm.hash.toString(16)}`);
  spr(A.plany === B.plany, "plan minut identyczny w dwóch przebiegach");
  spr(A.pm.hash === B.pm.hash && A.pm.klatki === B.pm.klatki, "ruch postaci na boisku identyczny w dwóch przebiegach");
  spr(A.wynik === C.wynik && A.staty === C.staty && A.kartki === C.kartki, `widok 3D nie zmienia wyniku ani statystyk (z widokiem ${A.wynik}, bez ${C.wynik})`);
  spr(A.losowania === 0, `warstwa 3D nie woła Math.random (wywołań: ${A.losowania})`);
}

// ══ (b)+(c) ZGODNOŚĆ I FIZYKA ══
log(`\n══ (b) ZGODNOŚĆ Z SYMULACJĄ i (c) FIZYKA — ${N} meczów, szczeble 1–9, warunki: ${WARUNKI.map((w) => w[0]).join(", ")} ══`);
const st = nowe(); const wgSz = new Map<number, { m: number; gole: number; strz: number; faule: number }>();
{
  ustawZiarno(2026); const t0 = performance.now(); let i = 0;
  for (const [d, g, p] of pary(s, N)) {
    const kop = JSON.stringify([d, g].flatMap((k) => s.kluby[k].zawodnicy).map((id) => s.zawodnicy[id]));
    cisza(); const { m } = rozegraj(s, d, g, { st, fizyka: i++ }); glos();
    for (const z of JSON.parse(kop)) if (z) s.zawodnicy[z.id] = z;
    const a = wgSz.get(p) ?? { m: 0, gole: 0, strz: 0, faule: 0 }; a.m++; a.gole += m.gd + m.gg; a.strz += m.staty.strz[0] + m.staty.strz[1]; a.faule += m.staty.faule[0] + m.staty.faule[1]; wgSz.set(p, a);
  }
  log(`  czas: ${fmt((performance.now() - t0) / 1000, 1)} s (${N} meczów, ${st.minuty} minut, ${st.loty} lotów piłki z fizyką)`);
  for (const [p, a] of [...wgSz].sort((x, y) => x[0] - y[0])) log(`  szczebel ${p} (${s.ligi[p - 1].nazwa.slice(0, 22).padEnd(22)}): meczów ${a.m}, gole/m ${fmt(a.gole / a.m)}, strzały/m ${fmt(a.strz / a.m, 1)}, faule/m ${fmt(a.faule / a.m, 1)}`);
  log(`  strzały: sim ${st.strzSim} · 3D ${st.strz3D} | gole: sim ${st.goleSim} · 3D ${st.gole3D} | faule (licznik): sim ${st.fauleSim} · 3D ${st.faule3D} (widocznych fauli z karnymi i przed kartką: ${st.fauleWidoczne})`);
  spr(st.strzSim === st.strz3D && st.nieStrz === 0, `strzały 3D = symulacja (minut niezgodnych: ${st.nieStrz})`);
  spr(st.goleSim === st.gole3D && st.nieGol === 0, `gole 3D = symulacja (minut niezgodnych: ${st.nieGol})`);
  spr(st.fauleSim === st.faule3D && st.nieFaul === 0, `faule 3D = symulacja (minut niezgodnych: ${st.nieFaul})`);
  spr(st.kartki === st.kartkiZFaulem, `kartka za faul pokazana przy faulu ukaranego (${st.kartkiZFaulem}/${st.kartki})`);
  spr(st.upadkiBezFaulu === 0, `upadki i gwizdki tylko przy faulach z symulacji (bez: ${st.upadkiBezFaulu})`);
  spr(st.uwagi === 0, `plan bez sprzeczności z licznikiem silnika (uwag: ${st.uwagi})`);
  log(`  pojedynki: ${Object.entries(st.pojedynki).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  log(`  bramkarz: ${Object.entries(st.gk).sort().map(([k, v]) => `${k} ${v}`).join(", ")}`);
  log(`  fizyka strzałów: ${st.strzaly} · gol wpada ${st.golWpada}/${st.golMeczy} · obrona w bramce ${st.obronaWpada} · obok w bramce ${st.obokWpada} · słupek z kontaktem ${st.slupekKontakt}/${st.slupki}`);
  spr(st.golWpada === st.golMeczy, `każdy gol z symulacji wpada do bramki w fizyce (${st.golWpada}/${st.golMeczy})`);
  spr(st.obronaWpada === 0 && st.obokWpada === 0, "obrona i strzał obok nie wpadają do bramki");
  spr(st.slupekKontakt >= st.slupki * 0.9, `słupek/poprzeczka: piłka trafia w obramowanie (${st.slupekKontakt}/${st.slupki})`);
  log(`  (c) loty: ${st.loty} · pod murawą ${st.podMurawa} · za siatką ${st.przezSiatke} · strzał v0 ${fmt(st.vStrzMin, 1)}–${fmt(st.vStrzMax, 1)} m/s · podanie v0 maks. ${fmt(st.vPodMax, 1)} m/s`);
  spr(st.podMurawa === 0, "piłka nigdy pod murawą");
  spr(st.przezSiatke === 0, "piłka nigdy nie przelatuje przez siatkę");
  spr(st.vStrzMin > 12 && st.vStrzMax < 46, `prędkość strzałów wiarygodna (${fmt(st.vStrzMin, 1)}–${fmt(st.vStrzMax, 1)} m/s)`);
  spr(st.vPodMax < 40, `prędkość podań wiarygodna (maks. ${fmt(st.vPodMax, 1)} m/s — przerzut 70–80 m po przekątnej; opór bez kryzysu oporu)`);
  const dr = st.wiatrDryf; if (dr.length) log(`  wiatr 8 m/s: dryf strzału w połowie lotu śr. ${fmt(dr.reduce((a, b) => a + b, 0) / dr.length, 2)} m (maks. ${fmt(Math.max(...dr), 2)} m), punkt końcowy bez zmian (celowanie)`);
  spr(dr.length > 0 && Math.max(...dr) > 0.05, "wiatr znosi piłkę w locie");
}
// (c) murawa wg pogody: kozioł i toczenie
{
  const kozl = (w: WarunkiMurawy) => { const f = parametryMurawy(w); return { odb: f.odbicie, tocz: f.toczenie, tarcie: f.tarcieOdbicia }; };
  const su = kozl({}), de = kozl({ mokro: true }), mr = kozl({ mroz: true }), sn = kozl({ snieg: true });
  log(`  murawa: sucho odbicie ${fmt(su.odb)} toczenie ${fmt(su.tocz, 3)} | deszcz ${fmt(de.odb)}/${fmt(de.tocz, 3)} (poślizg: tarcie kozła ${de.tarcie}) | mróz ${fmt(mr.odb)}/${fmt(mr.tocz, 3)} | śnieg ${fmt(sn.odb)}/${fmt(sn.tocz, 3)}`);
  spr(de.tocz < su.tocz && de.tarcie < su.tarcie, "deszcz: piłka ślizga się (mniejsze toczenie i tarcie kozła)");
  spr(mr.odb > su.odb && mr.tocz < su.tocz, "mróz: twarda murawa — wyższy kozioł, dłuższe toczenie");
  spr(sn.tocz > su.tocz * 1.5 && sn.odb < su.odb, "śnieg: piłka grzęźnie");
  const r = rykoszet({ x: -20, y: 1, z: 0 }, 1, 0, 0.5); const v1 = Math.hypot(r.x, r.y, r.z);
  log(`  rykoszet od zawodnika: 20 m/s → ${fmt(v1, 1)} m/s, kierunek x ${fmt(r.x, 1)}`);
  spr(r.x > 0 && v1 < 12 && v1 > 3, "rykoszet: piłka odbija się od ciała i traci większość prędkości");
}

// ══ (d) TAKTYKA ══
log("\n══ (d) TAKTYKA WIDOCZNA NA BOISKU ══");
{
  const def = profilZUstawien({ nastawienie: "zrownowazone" });
  const wys = profilZUstawien({ nastawienie: "zrownowazone", liniaObrony: "wysoka", pressing: "wysoki", liniaPressingu: "wysoka", pulapka: true });
  const nis = profilZUstawien({ nastawienie: "zrownowazone", liniaObrony: "niska", pressing: "niski", liniaPressingu: "niska" });
  const L = SZYBKO ? 6 : 16, wyniki: Record<string, Pomiar> = {};
  for (const [nazwa, pd] of [["wysoko", wys], ["nisko", nis]] as const) {
    const pm = nowyPomiar(); ustawZiarno(4242);
    for (const [d, g] of pary(s, L)) { const kop = JSON.stringify([d, g].flatMap((k) => s.kluby[k].zawodnicy).map((id) => s.zawodnicy[id]));
      cisza(); rozegraj(s, d, g, { boisko: true, pm, prof: { dom: pd, gosc: def } }); glos(); for (const z of JSON.parse(kop)) if (z) s.zawodnicy[z.id] = z; }
    wyniki[nazwa] = pm;
  }
  const W = wyniki.wysoko, Nn = wyniki.nisko, gW = W.glebObr.dom.suma / W.glebObr.dom.n, gN = Nn.glebObr.dom.suma / Nn.glebObr.dom.n;
  log(`  linia obrony gospodarzy (śr. głębokość obrońców w obronie): wysoka ${fmt(gW, 1)} m · niska ${fmt(gN, 1)} m (profil: ${wys.linia}/${nis.linia} m)`);
  log(`  pressing gospodarzy: odbiory pressingiem na połowie rywala ${W.odbioryPress.dom} (wysoki) vs ${Nn.odbioryPress.dom} (niski); klatki z ≥ 2 pressującymi ${W.pressKlatki.dom} vs ${Nn.pressKlatki.dom}`);
  log(`  maks. prędkość postaci ${fmt(Math.max(W.vMax, Nn.vMax), 1)} m/s`);
  spr(gW > gN + 4, "wysoka linia obrony → obrońcy średnio wyżej niż przy niskiej");
  spr(W.odbioryPress.dom > Nn.odbioryPress.dom, "wysoki pressing → więcej odbiorów pressingiem na połowie rywala");
  spr(W.pressKlatki.dom > Nn.pressKlatki.dom * 1.5, "wysoki pressing → więcej pressujących na połowie rywala");
  spr(Math.max(W.vMax, Nn.vMax) < 9.5, "prędkość postaci wiarygodna (< 9,5 m/s)");
  // styl, szerokość i krycie — pojedyncza klatka
  const ukl: ZawodnikUkladu[] = []; for (const sd of ["dom", "gosc"] as const) for (const [k, [d, l]] of Object.entries(SLOT_XY)) if (["BR", "LO", "SO", "PO", "LP", "SP", "PP", "LS", "NAP", "PS", "DP"].includes(k)) ukl.push({ id: `${sd}${k}`, sd, d, l, br: k === "BR" });
  const poz = new Map(ukl.map((u) => [u.id, { x: u.sd === "dom" ? u.d : 100 - u.d, y: u.sd === "dom" ? u.l : 100 - u.l }]));
  const klatka = (pd: ProfilTaktyki, atakuje: Sd) => { const u = nowyUstawiacz(), w = new Map<string, CelUstawienia>(); u.klatka(ukl, (id) => poz.get(id), { x: atakuje === "dom" ? 60 : 40, y: 50 }, atakuje === "dom" ? "domSP" : "goscSP", { dom: pd, gosc: def }, { atakuje, odZmiany: 9, podanieWPrzod: false, czas: 0 }, w); return w; };
  const szer = (w: Map<string, CelUstawienia>) => Math.abs(w.get("domLS")!.y - w.get("domPS")!.y) * 0.68;
  const sz = szer(klatka(profilZUstawien({ szerokosc: "szeroka" }), "dom")), wa = szer(klatka(profilZUstawien({ szerokosc: "waska" }), "dom"));
  const kon = klatka(profilZUstawien({ stylAtaku: "kontra" }), "dom"), pos = klatka(profilZUstawien({ stylAtaku: "posiadanie" }), "dom");
  log(`  szerokość w ataku (skrzydłowi): szeroka ${fmt(sz, 1)} m · wąska ${fmt(wa, 1)} m | napastnik: kontra x ${fmt(kon.get("domNAP")!.x, 1)} vs posiadanie ${fmt(pos.get("domNAP")!.x, 1)}; obrońca: kontra ${fmt(kon.get("domSO")!.x, 1)} vs posiadanie ${fmt(pos.get("domSO")!.x, 1)}`);
  spr(sz > wa + 5, "szerokość z ustawień widoczna w ataku");
  spr(kon.get("domSO")!.x < pos.get("domSO")!.x, "styl: przy kontrze obrońcy zostają niżej niż przy posiadaniu");
  const ind = klatka(profilZUstawien({ krycie: "za_czlowiekiem" }), "gosc"), str = klatka(profilZUstawien({ krycie: "strefowe" }), "gosc");
  const kr = (w: Map<string, CelUstawienia>) => [...w].filter(([id, c]) => id.startsWith("dom") && c.rola === "krycie").length;
  log(`  krycie (obrona gospodarzy): indywidualne — kryjących ${kr(ind)}, strefa — ${kr(str)}`);
  spr(kr(ind) >= 4, "krycie indywidualne: obrońcy i pomocnicy przy „swoich” rywalach");
  // bramkarz: dwusieczna, wyjścia
  const b1 = ustawienieBramkarza(20, 10), b2 = ustawienieBramkarza(60, 0), b3 = ustawienieBramkarza(6, 0);
  log(`  bramkarz: piłka 20 m z boku 10 m → ${fmt(b1.od, 1)} m od linii, ${fmt(b1.bok, 2)} m w bok | piłka 60 m → ${fmt(b2.od, 1)} m | sam na sam 6 m → ${fmt(b3.od, 1)} m`);
  spr(b1.bok > 0.3 && b1.bok < 3.3 && b2.od > b1.od && b3.od > 1.2 && b3.od < 5, "bramkarz: kąt w stronę piłki, wyżej przy piłce daleko, skraca kąt sam na sam");
  spr(wyjscieDoDosrodkowania({ od: 4, bok: 0 }, 2.5, "strzal", { przedpole: 1 }, "x") === "zostaje", "bramkarz nie wychodzi do dośrodkowania, po którym silnik ma strzał");
  // ten sam profil bez względu na to, kto ogląda (kariera menedżera i zawodnika)
  cisza(); const [d0, g0] = pary(s, 1)[0]; const m0 = rozpocznijMeczNaZywo(s, d0, g0); krokMinuty(s, m0); glos();
  const p1 = JSON.stringify(profilTaktyki(s, m0, "dom")); m0.moja = m0.moja === "dom" ? "gosc" : "dom"; const p2 = JSON.stringify(profilTaktyki(s, m0, "dom"));
  spr(p1 === p2, "profil taktyki nie zależy od strony oglądającego (obie kariery widzą to samo)");
}

// ══ (e) KOSZT JS NA KLATKĘ ══
log("\n══ (e) KOSZT JS NA KLATKĘ (Node, logika ustawienia 22 zawodników) ══");
{
  przywrocLosowosc(); ustawZiarno(5);
  const ukl: ZawodnikUkladu[] = []; for (const sd of ["dom", "gosc"] as const) for (const [k, [d, l]] of Object.entries(SLOT_XY)) if (["BR", "LO", "SO", "PO", "LP", "SP", "PP", "LS", "NAP", "PS", "DP"].includes(k)) ukl.push({ id: `${sd}${k}`, sd, d, l, br: k === "BR" });
  const poz = new Map(ukl.map((u) => [u.id, { x: u.sd === "dom" ? u.d : 100 - u.d, y: u.sd === "dom" ? u.l : 100 - u.l }]));
  const blok = { linia: 34, pressing: 78, dlugosc: 34, szerokosc: 44, intensywnosc: 0.5, rodzaj: "sredni" as const, pulapka: false };
  const prof = { dom: profilZUstawien({}, blok), gosc: profilZUstawien({}, blok) };
  const K = 20000; let sink = 0;
  const przed = () => { // dawna logika klatki: najbliższy pressujący + blok (glebokoscZBloku / szerokoscZBloku) + bramkarz
    const bx = 30 + Math.random() * 40, by = 20 + Math.random() * 60; let nd = 1e9, pr = "";
    for (const u of ukl) if (u.sd === "gosc" && !u.br) { const p = poz.get(u.id)!; const dd = (p.x - bx) ** 2 + (p.y - by) ** 2; if (dd < nd) { nd = dd; pr = u.id; } }
    for (const u of ukl) { let d = u.d * 0.62 + 6 + (bx - 50) * 0.42, l = u.l + (by - 50) * 0.33; if (u.sd === "gosc" && !u.br) { d = glebokoscZBloku(u.d, blok, 0); l = szerokoscZBloku(u.l, blok, by, 0); } if (u.br) { d = 2 + Math.max(0, 40 - bx) * 0.02; l = 50 + (by - 50) * 0.35; } sink += d + l + (u.id === pr ? 1 : 0); }
  };
  const ust = nowyUstawiacz(), w = new Map<string, CelUstawienia>();
  const po = () => {
    const bx = 30 + Math.random() * 40, by = 20 + Math.random() * 60;
    ust.klatka(ukl, (id) => poz.get(id), { x: bx, y: by }, "domSP", prof, { atakuje: "dom", odZmiany: Math.random() * 6, podanieWPrzod: Math.random() < 0.1, czas: Math.random() * 100 }, w);
    for (const u of ukl) if (u.br) { const g = ustawienieBramkarza((u.sd === "dom" ? bx : 100 - bx) * 1.05, (by - 50) * 0.68); sink += g.od; }
  };
  const mierz = (f: () => void) => { for (let i = 0; i < 2000; i++) f(); const t0 = performance.now(); for (let i = 0; i < K; i++) f(); return ((performance.now() - t0) / K) * 1000; };
  const uP = mierz(przed), uN = mierz(po);
  // plan minuty: raz na minutę (≈ 1 na 300–900 klatek), dla pełnego obrazu — koszt jednego planu
  const sek: PunktAkcji[] = [{ x: 30, y: 40, nosnik: "domSP" }, { x: 45, y: 60, nosnik: "domLP" }, { x: 60, y: 20, nosnik: "goscSO" }, { x: 70, y: 50, nosnik: "domNAP" }, { x: 100, y: 48, nosnik: "domNAP", zdarzenie: "gol" }];
  const wp = { klucz: "a|b|1|10", sek, sd: (id?: string) => (id?.startsWith("dom") ? "dom" as const : id ? "gosc" as const : undefined), br: () => false, delta: { strz: [1, 0] as [number, number], faule: [1, 1] as [number, number], gole: [1, 0] as [number, number] }, kartki: [] };
  const t0 = performance.now(); for (let i = 0; i < 5000; i++) sink += planMinuty(wp).odcinki.length; const uPlan = ((performance.now() - t0) / 5000) * 1000;
  log(`  przed (1.11): ${fmt(uP, 1)} µs/klatkę · po (1.11.1): ${fmt(uN, 1)} µs/klatkę · różnica +${fmt(uN - uP, 1)} µs (${fmt(((uN - uP) / 33333) * 100, 3)}% klatki 30 kl./s)`);
  log(`  plan minuty: ${fmt(uPlan, 1)} µs raz na minutę meczu (≈ +${fmt(uPlan / 600, 2)} µs/klatkę przy ~20 s minuty w 3D) · rykoszety: tylko gdy piłka wolna (22 testy odległości na krok fizyki)`);
  spr(uN - uP < 150, `dodatkowy koszt JS na klatkę < 0,15 ms (jest ${fmt((uN - uP) / 1000, 3)} ms)`);
  void sink;
}

log(`\n${bledy ? "✘" : "✔"} Tester łatki 1.11.1: ${ok} OK, ${bledy} błędów`);
process.exit(bledy ? 1 : 0);
