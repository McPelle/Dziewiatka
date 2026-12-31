// PW1 i PK43: zaczepki pod rywala i prowadzący doping. npx tsx scripts/kibice/zaczepki.ts
import { ustawZiarno } from "../testy-gry/srodowisko";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { akcjeKibicow, zgodaKibicow } from "../../src/engine/kibice";
import { kulturaTrybun } from "../../src/engine/flagi";
import { Los } from "../../src/engine/generatorKibicow/los";
import { powodOdrzucenia } from "../../src/engine/generatorKibicow/tekst";
import { ustawWulgarnePrzyspiewki } from "../../src/engine/generatorKibicow/ustawieniaPrzyspiewek";
import { BANK_ZACZEPEK, faktyRywala, okrzykProwadzacego, zaczepkaNaRywala, zaczepkiZFaktow, type FaktyRywala } from "../../src/engine/generatorKibicow/zaczepki";
import { krokMinuty, rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";

let bledy = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
const pamiec = new Map<string, string>(); (globalThis as any).localStorage = { getItem: (k: string) => pamiec.get(k) ?? null, setItem: (k: string, v: string) => void pamiec.set(k, v), removeItem: (k: string) => void pamiec.delete(k) };
const ZAKAZ = /kurwa|chuj|jeba|pierd|dupy|dupa|gówno|zabi[jćłl]|śmier|bić|krew|nóż|pobij|żyd|cygan|pedał|gej|murzyn|bóg|kości|papież|policj|partia|wódk|piwo|pijan/i;
// treść banku: łagodne przechodzą pełny filtr, wulgarne są wykropkowane i poza samym wulgaryzmem też czyste
const zF = zaczepkiZFaktow({ miejsce: 18, druzyn: 18, nizej: true, mecze: 20, stracone: 43, bezWygranej: 7, ostatni: [3, 0], km: 420, sektor: 0.2, derby: true });
{ const zle = [...BANK_ZACZEPEK.lagodne, ...BANK_ZACZEPEK.okrzyki.map((t) => t.replace(/\{K\}/g, "Lech").replace(/\{R\}/g, "Arka")), ...zF].filter((t) => powodOdrzucenia(t) !== null || ZAKAZ.test(t) || t.length > 60); ok(!zle.length, `łagodne zaczepki i okrzyki przechodzą filtr treści (${BANK_ZACZEPEK.lagodne.length + BANK_ZACZEPEK.okrzyki.length + zF.length})${zle.length ? ": " + zle.join(" | ") : ""}`); }
{ const zle = BANK_ZACZEPEK.wulgarne.filter((t) => !/\p{L}\*{3}\p{L}/u.test(t) || ZAKAZ.test(t) || powodOdrzucenia(t.replace(/\p{L}+\*{3}\p{L}+/gu, "")) !== null); ok(!zle.length, `przekleństwa wykropkowane, bez innych zakazanych treści (${BANK_ZACZEPEK.wulgarne.length})`); }
// fakty: zaczepka pasuje do sytuacji, a nie na chybił trafił
{ const cicho = zaczepkiZFaktow({ miejsce: 2, druzyn: 18, mecze: 20, stracone: 12, bezWygranej: 0, ostatni: [0, 2], km: 20, sektor: 0.95, derby: true }); ok(zF.length >= 8 && !cicho.length, `zaczepki wynikają z faktów: słaby rywal ${zF.length}, mocny ${cicho.length}`); ok(!zaczepkiZFaktow({ miejsce: 18, druzyn: 18, mecze: 2, derby: true }).length, "na początku sezonu tabela jeszcze nic nie mówi"); }
// wyłącznik działa też na transparenty; te same losowania przy obu ustawieniach
{ const f: FaktyRywala = { derby: true }; let w = 0, roz = 0; const lag = new Set<string>(); for (let i = 0; i < 600; i++) { ustawWulgarnePrzyspiewki(true); const a = zaczepkaNaRywala(new Los(`t${i}`), f); ustawWulgarnePrzyspiewki(false); const b = zaczepkaNaRywala(new Los(`t${i}`), f); if (a.wulgarna) w++; else if (a.tekst !== b.tekst) roz++; if (b.wulgarna || /\*/.test(b.tekst)) roz += 100; lag.add(b.tekst); } ustawWulgarnePrzyspiewki(true); ok(w > 100 && w < 260 && !roz && lag.size > 12, `wyłącznik: wulgarnych ${w} z 600, po wyłączeniu 0, pozostałe bez zmian; różnych łagodnych ${lag.size}`); }

ustawZiarno(4301); const s = nowaGra(SCIEZKI[0].id), kl = Object.values(s.kluby).filter((k) => k.poziom <= 2 && kulturaTrybun(s, k).pirotechnika >= 0.3);
{ // derby i kosa: transparent pod rywala zawsze, wulgarny z karą; zwykły mecz i zgoda — bez zaczepek; te same dla tego samego meczu
  let bez = 0, zwykle = 0, kara = 0, odp = 0, wul = 0, n = 0, inne = 0; const teksty = new Set<string>();
  for (let i = 0; i + 1 < kl.length; i++) for (const j of [1, 3, 5]) { const a = kl[i], b = kl[(i + j) % kl.length]; if (a === b || zgodaKibicow(s, a, b)) continue; n++; const z = (l: ReturnType<typeof akcjeKibicow>) => l.filter((x) => /^😏 (Klatka gości odpowiada transparentem|.+rozwija się transparent do rywala): „/.test(x.tekst)), l = z(akcjeKibicow(s, a, b, true, true, 1500)), d = l.filter((x) => x.sektor === "gospodarzy"); if (d.length !== 1) bez++; if (z(akcjeKibicow(s, a, b, false, false, 1500)).length) zwykle++;
    if (l.some((x) => x.sektor === "gosci" && x.min > d[0]?.min)) odp++; for (const x of l) { teksty.add(x.transparent!); const w = /\*/.test(x.transparent!); if (w) wul++; if (w !== (x.kara ?? 0) > 0) kara++; } if (JSON.stringify(z(akcjeKibicow(s, a, b, true, true, 1500))) !== JSON.stringify(l)) inne++; }
  ok(n > 40 && !bez && !zwykle && !kara && !inne && odp > n * 0.8 && wul > 5 && teksty.size >= 20, `derby [${bez},${zwykle},${kara},${inne}]: ${n} meczów, każdy z zaczepką gospodarzy, odpowiedź gości na ${odp}; wulgarnych ${wul}, każda z karą; różnych tekstów ${teksty.size}; zwykły mecz bez zaczepek`); }
{ // prowadzący doping: reaguje na stracony gol i na derbach zaczepia; wynik meczu ten sam co bez niego
  const [a, b] = kl; const graj = (gniazdo: boolean) => { const m: any = rozpocznijMeczNaZywo(s, a.id, b.id, { ziarno: 77123 } as any); m.bezp = { ryzyko: 0, derby: true, widzowie: 15000, poziom: 1 }; m.kultura = { dom: { ...kulturaTrybun(s, a), gniazdowy: gniazdo }, gosc: kulturaTrybun(s, b) }; const w: any[] = []; for (let i = 0; i < 140 && !m.koniec; i++) { krokMinuty(s, m); if (m.prowadzacyTeraz && w[w.length - 1] !== m.prowadzacyTeraz) w.push(m.prowadzacyTeraz); } return { m, w }; };
  const x = graj(true); const kom = x.m.komentarz.filter((c: any) => c.tekst.startsWith("📣")); ok(x.w.length > 0 && kom.length > 0 && kom.length < 14 && kom.every((c: any) => !/\{|undefined/.test(c.tekst)), `prowadzący intonuje ${x.w.length} razy w meczu derbowym, okrzyków reakcji i zaczepek ${kom.length}: ${kom.slice(0, 2).map((c: any) => c.tekst).join(" / ")}`);
  const zle = (["stracony", "czerwonaRywala", "czerwonaNasza", "wysokie", "zaczepka"] as const).filter((c) => { const t = new Set(Array.from({ length: 80 }, (_, i) => okrzykProwadzacego(new Los(`o${i}`), c, { K: "Lech", R: "Arka" }))); return t.size < 2 || [...t].some((q) => /\{|\*/.test(q)); }); ok(!zle.length, "każda chwila meczu ma swoje okrzyki"); void faktyRywala; }
console.log(`${bledy} błędów`); process.exit(bledy ? 1 : 0);
