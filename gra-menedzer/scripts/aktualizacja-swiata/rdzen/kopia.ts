// Kopia zapasowa danych gry przed `--zastosuj` i wycofanie (`cofnij [--sezon X]`). Każda kopia: <WYJ>/<RRRR-RR>/kopie/<znacznik>/ z plikami
// (ścieżki względne do drzewa gry) i manifest.json (co, kiedy, jakim poleceniem, sumy SHA-1 przed i po).
import { createHash } from "crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { GRA, WYJ, WYJ_SEZONU, SEZON, plikGry } from "./sciezki";

export interface Manifest { znacznik: string; czas: string; gra: string; polecenie: string; sezon?: string; katalog?: string; pliki: { rel: string; istnial: boolean; sha1Przed?: string; sha1Po?: string }[]; cofnieta?: string }

const sha1 = (p: string) => existsSync(p) ? createHash("sha1").update(readFileSync(p)).digest("hex") : undefined;
const katalogKopii = () => join(WYJ_SEZONU(), "kopie");

export function zrobKopie(pliki: string[], polecenie: string): Manifest {
  const znacznik = new Date().toISOString().replace(/[:.]/g, "-");
  const kat = join(katalogKopii(), znacznik);
  const m: Manifest = { znacznik, czas: new Date().toISOString(), gra: GRA(), polecenie, sezon: SEZON(), katalog: kat, pliki: [] };
  for (const rel of [...new Set(pliki)]) {
    const src = plikGry(rel);
    const istnial = existsSync(src);
    if (istnial) { mkdirSync(dirname(join(kat, rel)), { recursive: true }); copyFileSync(src, join(kat, rel)); }
    m.pliki.push({ rel, istnial, sha1Przed: sha1(src) });
  }
  mkdirSync(kat, { recursive: true });
  writeFileSync(join(kat, "manifest.json"), JSON.stringify(m, null, 1));
  return m;
}

export function domknijKopie(m: Manifest): void {
  for (const p of m.pliki) p.sha1Po = sha1(plikGry(p.rel));
  writeFileSync(join(m.katalog ?? join(katalogKopii(), m.znacznik), "manifest.json"), JSON.stringify(m, null, 1));
}

/** Kopie wszystkich sezonów (albo jednego: sezon „2027/28”), od najnowszej. */
export function listaKopii(sezon?: string): Manifest[] {
  const katalogi: string[] = [];
  if (existsSync(WYJ())) for (const d of readdirSync(WYJ())) if (/^\d{4}-\d\d$/.test(d) && (!sezon || d === sezon.replace("/", "-")) && existsSync(join(WYJ(), d, "kopie"))) katalogi.push(join(WYJ(), d, "kopie"));
  return katalogi.flatMap((k) => readdirSync(k).map((z) => join(k, z, "manifest.json"))).filter(existsSync)
    .map((p) => ({ katalog: dirname(p), ...JSON.parse(readFileSync(p, "utf8")) }) as Manifest).sort((a, b) => b.znacznik.localeCompare(a.znacznik));
}

/** Przywraca kopię (domyślnie najnowszą niecofniętą). Plik zmieniony PO zastosowaniu przez kogoś innego nie jest nadpisywany bez --sila. */
export function cofnij(znacznik?: string, sila = false, sezon?: string): { przywrocone: string[]; pominiete: string[]; m?: Manifest } {
  const m = znacznik ? listaKopii(sezon).find((x) => x.znacznik === znacznik) : listaKopii(sezon).find((x) => !x.cofnieta && x.gra === GRA());
  if (!m) return { przywrocone: [], pominiete: ["brak kopii do wycofania"] };
  const kat = m.katalog!;
  const przywrocone: string[] = [], pominiete: string[] = [];
  for (const p of m.pliki) {
    const cel = plikGry(p.rel);
    if (!sila && p.sha1Po && sha1(cel) !== p.sha1Po) { pominiete.push(`${p.rel} — zmieniony po zastosowaniu (inny agent/gracz); użyj --sila`); continue; }
    if (p.istnial) { copyFileSync(join(kat, p.rel), cel); przywrocone.push(p.rel); }
    else if (existsSync(cel)) { rmSync(cel); przywrocone.push(`${p.rel} (usunięty — nie istniał przed zastosowaniem)`); }
  }
  m.cofnieta = new Date().toISOString();
  writeFileSync(join(kat, "manifest.json"), JSON.stringify(m, null, 1));
  return { przywrocone, pominiete, m };
}
