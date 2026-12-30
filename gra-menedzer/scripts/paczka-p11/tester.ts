// Tester paczki P11 (pkt 42c) — twarze prawdziwych osób, runda 5: kształt „analizą przez syntezę”, nowe modele koloru włosów
// i zarostu, przegląd ręczny najważniejszych osób (tabela nadpisań), łysienie ze zdjęcia, pierwszeństwo przeglądu ręcznego.
//   npx tsx scripts/paczka-p11/tester.ts      (kod wyjścia 0 = wszystko ✓)
import fs from "node:fs";
import path from "node:path";
import { dekoduj, KLUCZE_WZORU, kluczeTwarzyWzoru, normNazwy } from "../../src/data/twarzeRealne";
import { CECHY_REALNYCH } from "../../src/data/cechyRealnych";
import { parametryTwarzy, twarzWzoru, FRYZURY_EDYTORA, KOLORY_WLOSOW_EDYTOR, KOLORY_WLOSOW_EDYTOR as KWE, KOLORY_SKORY } from "../../src/ui/three/twarzParametry";
import { NADPISANIA, ODRZUCONE, polaNadpisania } from "./nadpisania";
import { dopasuj, indeksOsobGry, sedziowiePzpn, wczytajKatalog, wiekNa, iso, KATALOG_DOMYSLNY } from "../paczka-p8/osoby";
import type { KalibracjaP11 } from "./korekta";

const GRA = path.resolve(__dirname, "../..");
const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const sr = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const sd = (a: number[]) => { const m = sr(a); return Math.sqrt(sr(a.map((x) => (x - m) ** 2))); };
console.log("P11 — twarze prawdziwych osób, runda 5");

// 1. format danych: nowe pola wzoru (łysienie, przegląd ręczny), kodowanie
ok(KLUCZE_WZORU.slice(-3).join() === "lysy,pewny,okulary" && KLUCZE_WZORU.indexOf("m_azja") === KLUCZE_WZORU.length - 4, "twarzeRealne: pola „lysy”, „pewny” i „okulary” dopisane na końcu (stare pola bez zmian kolejności)");
const { osoby } = kluczeTwarzyWzoru();
const V = osoby.map((k) => [k, twarzWzoru({ seed: k, realna: true })!] as const);
ok(V.every(([, v]) => !!v && (v.lysy == null || (v.lysy >= 0 && v.lysy <= 1)) && (v.pewny == null || v.pewny === 1)), "wartości łysienia 0–1, znacznik przeglądu = 1");

// 2. przegląd ręczny: zakresy, bez juniorów, odrzucone zdjęcia, wpisane w dane
const ile = Object.keys(NADPISANIA).length;
ok(ile >= 120, `tabela przeglądu ręcznego: ${ile} osób (≥ 120)`);
ok(Object.values(NADPISANIA).every((n) => (n.kolorWlosow == null || (Number.isInteger(n.kolorWlosow) && n.kolorWlosow >= 0 && n.kolorWlosow < KWE.length)) && (n.fryzura == null || (Number.isInteger(n.fryzura) && n.fryzura >= 0 && n.fryzura < FRYZURY_EDYTORA.length))
  && (n.zarost == null || [0, 1, 2, 3, 4, 5, 6].includes(n.zarost)) && (n.lysy == null || (n.lysy >= 0 && n.lysy <= 1)) && (n.karnacja == null || (n.karnacja >= 0 && n.karnacja <= 7))), "przegląd ręczny: wartości w paletach i zakresach edytora wyglądu");
void KOLORY_WLOSOW_EDYTOR; void KOLORY_SKORY;
const katDost = fs.existsSync(path.join(KATALOG_DOMYSLNY, "katalog.json"));
if (katDost) {
  const kat = new Map(wczytajKatalog().map((k) => [k.id, k] as const)); const ix = indeksOsobGry(), sedz = sedziowiePzpn();
  const juniorzy = Object.keys(NADPISANIA).filter((id) => { const d = iso(kat.get(id)?.dob); return d && wiekNa(d) < 18; });
  ok(!juniorzy.length, `przegląd ręczny bez juniorów (< 18 lat)${juniorzy.length ? ": " + juniorzy.join(", ") : ""}`);
  let zgodne = 0, razem = 0; const zle: string[] = [];
  for (const [id, n] of Object.entries(NADPISANIA)) {
    const k = kat.get(id); if (!k) continue; const d = dopasuj(k, ix, sedz); if (d.rodzaj !== "osoba") continue;
    razem++; const v = twarzWzoru({ seed: d.klucz, realna: true }); const p = polaNadpisania(n);
    if (v && Object.entries(p).every(([kl, x]) => (kl === "fryzura" ? Math.round(v[kl]) === x : v[kl] === x))) zgodne++; /* fryzura 11 (kok): kod 2 znaków kończy się na 10,94 → w grze Math.round */ else zle.push(id);
  }
  ok(razem > 100 && zgodne === razem, `przegląd ręczny wpisany w dane gry: ${zgodne}/${razem}${zle.length ? " (" + zle.slice(0, 4).join(", ") + ")" : ""}`);
  const odrz = Object.keys(ODRZUCONE).filter((id) => { const k = kat.get(id); if (!k) return false; const d = dopasuj(k, ix, sedz); return d.rodzaj === "osoba" && !!twarzWzoru({ seed: d.klucz, realna: true }); });
  ok(!odrz.length, `zdjęcia odrzucone w przeglądzie (inna osoba / brak twarzy) nie dają twarzy z wzoru${odrz.length ? ": " + odrz.join(", ") : ""}`);
  const luki = fs.readFileSync(path.join(GRA, "docs/LUKI_P8.txt"), "utf8");
  ok(Object.keys(ODRZUCONE).every((id) => { const k = kat.get(id); return !k || luki.includes(`${k.imie} ${k.nazwisko}`); }), "odrzucone zdjęcia opisane w lukach (docs/LUKI_P8.txt)");
} else console.log("  (katalog zdjęć niedostępny — sprawdzenia katalogu pominięte)");

// 3. pierwszeństwo przeglądu ręcznego przed danymi tekstowymi + łysienie ze zdjęcia (w grze: parametryTwarzy)
{
  const pewne = V.filter(([, v]) => v.pewny === 1);
  ok(pewne.length >= 100, `osoby z przeglądem ręcznym w danych gry: ${pewne.length}`);
  const konfl = pewne.filter(([k, v]) => { const c = CECHY_REALNYCH[k]; return c?.zarost != null && v.zarost != null && c.zarost !== v.zarost; });
  const tr = konfl.filter(([k, v]) => { const p = parametryTwarzy({ seed: k, realna: true, wiek: 30, rola: "zawodnik", dna: 777 }); return p.zarost === v.zarost; });
  ok(tr.length === konfl.length, `zarost z przeglądu ręcznego wygrywa z danymi tekstowymi (${tr.length}/${konfl.length} osób z rozbieżnością)`);
  const lysi = pewne.filter(([, v]) => (v.lysy ?? 0) >= 0.8);
  ok(lysi.length > 0 && lysi.every(([k]) => { const p = parametryTwarzy({ seed: k, realna: true, wiek: 40, rola: "trener", dna: 778 }); return p.lysina > 0.4 && p.zakola > 0.8; }), `łysienie ze zdjęcia (lysy ≥ 0,8) → łysina i zakola w twarzy 3D (${lysi.length} osób)`);
  const pelne = pewne.filter(([, v]) => (v.lysy ?? 0) < 0.1);
  ok(pelne.length > 0 && pelne.slice(0, 20).every(([k]) => { const a = parametryTwarzy({ seed: k, realna: true, wiek: 70, rola: "trener", dna: 780 }); const b = parametryTwarzy({ seed: k, realna: true, wiek: 25, rola: "trener", dna: 780 }); return a.zakola >= b.zakola; }), `osoby bez łysienia na zdjęciu (${pelne.length}) — łysienie z wiekiem dalej z DNA (nie zamrożone)`);
  const kol = pewne.filter(([, v]) => v.kolorWlosow != null).slice(0, 40);
  const hx = (q: string) => [1, 3, 5].map((i) => parseInt(q.slice(i, i + 2), 16) / 255); const lm = (c: number[]) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
  const wyn = kol.map(([k, v]) => { const p = parametryTwarzy({ seed: k, realna: true, wiek: 24, rola: "zawodnik", dna: 779 }); const e = hx(KWE[v.kolorWlosow]); return p.wlosy.every((x: number, i: number) => Math.abs(x - e[i]) < 0.02) ? 1 : lm(p.wlosy) < lm(e) ? 0 : -1; });
  // 0 = przyciemnione regułą kontrastu gry (włosy nie mogą zlać się ze skórą — np. platyna na jasnej skórze, czarne na ciemnej)
  ok(!wyn.includes(-1) && wyn.filter((x) => x === 1).length >= kol.length * 0.8, `kolor włosów z przeglądu ręcznego trafia do twarzy 3D (${wyn.filter((x) => x === 1).length}/${kol.length} dokładnie, reszta przyciemniona regułą kontrastu)`);
}

// 4. modele rundy 5: lepsze niż P8 w walidacji krzyżowej
{
  const kal = JSON.parse(fs.readFileSync(path.join(__dirname, "kalibracja-p11.json"), "utf8")) as KalibracjaP11;
  const p8 = JSON.parse(fs.readFileSync(path.join(GRA, "scripts/paczka-p8/kalibracja-zdjec.json"), "utf8")) as { ocena: Record<string, number> };
  ok(kal.ocena.kolorMAE < p8.ocena.kolorMAE, `kolor włosów: błąd (walidacja krzyżowa) ${kal.ocena.kolorMAE} < P8 ${p8.ocena.kolorMAE}`);
  ok(kal.ocena.zarostTrafnosc > p8.ocena.zarostTrafnosc, `zarost: trafność ${kal.ocena.zarostTrafnosc} > P8 ${p8.ocena.zarostTrafnosc}`);
  ok(!/[A-Za-z0-9+/=]{200,}/.test(JSON.stringify(kal)) && fs.statSync(path.join(__dirname, "kalibracja-p11.json")).size < 20_000, "kalibracja-p11.json: same wagi (mały plik, bez obrazów)");
}

// 5. kształt: zróżnicowany (nie „przeciętny”), nie przyklejony do granic suwaków; ocena dopasowania (pamięć narzędzia)
{
  const kl = ["m_szczeka", "m_glowa_szer", "m_glowa_dl", "m_broda_dl", "m_nos_dl", "m_usta_szer", "m_oczy_rozstaw", "m_tusza"];
  const W = V.map(([, v]) => v).filter((v) => v.m_szczeka != null);
  ok(kl.every((m) => sd(W.map((v) => v[m] ?? 0)) > 0.15), `kształt zróżnicowany: rozrzut morfów ${kl.map((m) => sd(W.map((v) => v[m] ?? 0)).toFixed(2)).join("/")} (> 0,15)`);
  const przy = (m: string) => W.filter((v) => { const x = v[m] ?? 0; return x <= -0.59 || x >= 0.79; }).length / Math.max(1, W.length);
  ok(kl.every((m) => przy(m) < 0.25), "kształt: mniej niż 25% osób na granicy suwaka (bez wspólnego przesunięcia zdjęć)");
  ok(W.every((v) => v.m_waga === 0 && v.m_chudy === 0), "waga/chudość neutralne (pełność twarzy niesie tusza — jak P8)");
  const oc = path.join((process.env.DZ_SCRATCH ?? "/tmp/claude-0/-home-user/025f8b9d-3fb5-53a5-86a1-967f60dc046d/scratchpad"), "p11_cache/ocena-ksztaltu.json");
  if (fs.existsSync(oc)) { const o = JSON.parse(fs.readFileSync(oc, "utf8")) as { n: number; przed: number; po: number }; ok(o.n > 200 && o.po < o.przed * 0.8, `błąd dopasowania proporcji (render gry vs zdjęcie, ${o.n} osób): ${o.przed.toFixed(3)} → ${o.po.toFixed(3)}`); }
  else console.log("  (ocena kształtu niedostępna — pominięto)");
}

// 6. w grze brak zdjęć, narzędzia P11 poza grą
{
  const src = (d: string, out: string[] = []): string[] => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const q = path.join(d, e.name); if (e.isDirectory()) src(q, out); else if (/\.(ts|tsx)$/.test(e.name)) out.push(q); } return out; };
  const pl = src(path.join(GRA, "src"));
  ok(!pl.some((f) => /paczka-p11|kalibracja-p11|p11_cache|from\s+["'][^"']*nadpisania["']/.test(fs.readFileSync(f, "utf8"))), "gra nie czyta narzędzi P11 (tabela nadpisań i wagi tylko w narzędziu — do gry trafiają liczby w twarzeRealne)");
  const dane = fs.readFileSync(path.join(GRA, "src/data/twarzeRealne.ts"), "utf8");
  ok(!/data:image|base64|https?:|\.jpe?g/i.test(dane) && fs.statSync(path.join(GRA, "src/data/twarzeRealne.ts")).size < 150_000, "twarzeRealne: tylko liczby, mały plik");
  ok(osoby.every((k) => normNazwy(k) === k), "klucze osób znormalizowane");
}

if (bledy.length) { console.log(`\nBŁĘDY (${bledy.length}):\n  ${bledy.join("\n  ")}`); process.exit(1); }
console.log("\nOK — P11 twarze, runda 5");
void dekoduj;
