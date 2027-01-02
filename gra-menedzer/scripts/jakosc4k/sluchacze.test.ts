// npx tsx scripts/jakosc4k/sluchacze.test.ts — zamknięty silnik rysowania niczego nie trzyma (silnik/obraz/sluchaczeKarty.ts); bez przeglądarki, kilka sekund.
// three.js przy pierwszym rysowaniu dopisuje do siatki, obrazu i materiału nasłuch „dispose”, a ten pamięta swój silnik. Rzeczy wspólne dla wielu meczów prowadzą go przez pudełko, które po zamknięciu silnika jest puste.
// Trzy miejsca gry zakładają własne wersje tych metod, w kolejności zależnej od tego, co gracz otworzył: mecz od razu po starcie, awatary przed meczem, okno 360° po meczu. Każda kolejność ma osobny proces.
import { spawnSync } from "node:child_process"; import * as THREE from "three";
const KOLEJNOSC = { mecz: "mecz od razu po starcie gry", awatary: "awatary przed pierwszym meczem", okno: "okno 360° po pierwszym meczu" }, ktora = process.argv[2] as keyof typeof KOLEJNOSC | undefined;
type Rzecz = { addEventListener(t: "dispose", f: unknown): void; removeEventListener(t: "dispose", f: unknown): void; hasEventListener(t: "dispose", f: unknown): boolean; dispose(): void; _listeners?: Record<string, unknown[]> };
async function proba(k: keyof typeof KOLEJNOSC): Promise<number> {
  const { ZasobyKarty } = await import("../../src/ui/jakosc4k/zasobyKarty"), zle: string[] = [], sprawdz = (w: boolean, opis: string) => { if (!w) zle.push(opis); };
  if (k === "awatary") new ZasobyKarty();
  await import("../../public3d/mecz3d-nowy/silnik/obraz/szybkieWczytanie"); const { sluchaczeKarty } = await import("../../public3d/mecz3d-nowy/silnik/obraz/sluchaczeKarty");
  const WSPOLNE = { siatka: new THREE.BufferGeometry(), materiał: new THREE.MeshBasicMaterial(), obraz: new THREE.Texture(), cel: new THREE.RenderTarget(4, 4) } as unknown as Record<string, Rzecz>, ile = (o: Rzecz) => o._listeners?.dispose?.length ?? 0, sprzatniete: string[] = [], slady: WeakRef<object>[] = [];
  /** jak WebGLRenderer: nasłuch powstaje razem z silnikiem i go pamięta, a dopisuje się w trakcie rysowania */
  const silnik = (nr: number) => { const r = { nr, render() { for (const o of Object.values(WSPOLNE)) o.addEventListener("dispose", na); }, dispose() { /* karta oddana */ } }, na = (e: { target: Rzecz }) => { e.target.removeEventListener("dispose", na); sprzatniete.push(`${r.nr}`); }; sluchaczeKarty(r); return { r, na }; };
  const mecz = (nr: number) => {
    const s = silnik(nr); if (k === "okno" && nr === 1) new ZasobyKarty();
    s.r.render(); s.r.render(); for (const [n, o] of Object.entries(WSPOLNE)) { sprawdz(ile(o) === 1, `mecz ${nr}: ${n} ma ${ile(o)} wpisów zamiast jednego`); sprawdz(o.hasEventListener("dispose", s.na), `mecz ${nr}: ${n} nie pamięta wpisu`); }
    for (const [n, o] of Object.entries(WSPOLNE)) { sprzatniete.length = 0; o.dispose(); sprawdz(sprzatniete.join() === `${nr}`, `mecz ${nr}: ${n} nie oddał danych żywemu silnikowi (${sprzatniete.join() || "nic"})`); sprawdz(ile(o) === 0, `mecz ${nr}: ${n} po oddaniu ma ${ile(o)} wpisów`); }
    s.r.render(); s.r.dispose(); slady.push(new WeakRef(s.r)); };
  for (let nr = 1; nr <= 3; nr++) mecz(nr);
  for (let i = 0; i < 6; i++) { await new Promise((ok) => setTimeout(ok, 20)); (globalThis as unknown as { gc: () => void }).gc(); }
  slady.forEach((q, i) => sprawdz(!q.deref(), `zamknięty silnik meczu ${i + 1} został w pamięci`)); console.log(`${zle.length ? "✗" : "✓"} ${KOLEJNOSC[k]}${zle.length ? ": " + zle.slice(0, 8).join(" · ") : ""}`); return zle.length ? 1 : 0;
}
if (ktora) void proba(ktora).then((w) => process.exit(w), (e) => { console.error(e); process.exit(1); });
else {
  let zle = 0; for (const k of Object.keys(KOLEJNOSC)) { const w = spawnSync(process.execPath, ["--expose-gc", ...process.execArgv, process.argv[1], k], { encoding: "utf8" }); process.stdout.write(w.stdout); if (w.status) { zle++; process.stdout.write(w.stderr.slice(0, 1500)); } }
  console.log(zle ? `✗ SŁUCHACZE: ${zle} z 3 kolejności trzyma zamknięte silniki` : "✓ SŁUCHACZE: w każdej kolejności zamknięty silnik znika z pamięci, a żywy sprząta jak dotąd"); process.exit(zle ? 1 : 0);
}
