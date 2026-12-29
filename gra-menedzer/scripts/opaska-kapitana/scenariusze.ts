// 2.2.0: scenariusze zdjęć opaski i naszywek Z GRY (strojMeczu / opaskaHali) → kap3d.json dla render3d.mjs (cały strój: herb, naszywki, sponsorzy).
//   npx tsx scripts/opaska-kapitana/scenariusze.ts <wyjście.json> [id,id…]     (obrazy wkładane jako data URI)
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import "../naszywki-meczu/atrapaRN";
import { readFileSync, writeFileSync } from "node:fs"; import { execSync } from "node:child_process"; import path from "node:path"; import { fileURLToPath } from "node:url";
import type { StanGry } from "../../src/engine/types";
console.warn = () => {};
const GRA = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
(async () => {
  const { startKariery } = await import("../testy-gry/kariera"); const { SCIEZKI } = await import("../../src/data/sciezki");
  const { strojMeczu } = await import("../../src/ui/naszywkiObraz"); const { kity } = await import("../../src/ui/strojeDane");
  const { kluczHerbu } = await import("../../src/ui/herbKlucz"); const { uriHerbuGenerowanego } = await import("../../src/ui/herbGenSvg"); const { HERBY } = await import("../../src/data/herby");
  const pliki = execSync("git ls-files assets", { cwd: GRA, encoding: "utf8", maxBuffer: 1 << 26 }).split("\n");
  const dane = (u: string) => { if (!u.startsWith("zasob:")) return u; const f = pliki.find((x) => x.endsWith("/" + u.slice(6))); if (!f) throw new Error("brak pliku " + u); return `data:image/${f.endsWith("png") ? "png" : f.endsWith("webp") ? "webp" : "jpeg"};base64,${readFileSync(path.join(GRA, f)).toString("base64")}`; };
  const wloz = (x: unknown): unknown => (typeof x === "string" ? dane(x) : Array.isArray(x) ? x.map(wloz) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, wloz(v)])) : x);
  const tylko = process.argv[3]?.split(","); const out: object[] = [];
  const dodaj = (id: string, tytul: string, s: StanGry, klubId: string, mecz: unknown, o: { komplet?: number; wariant?: "A" | "B" | "C" } = {}) => {
    if (tylko && !tylko.includes(id)) return; const k = s.kluby[klubId]; if (o.wariant) k.opaskaWariant = o.wariant; const kit = kity(k).pole[o.komplet ?? 0];
    const st = strojMeczu(s as never, mecz as never, klubId, { kit, bezEdycji: true }); const kl = kluczHerbu(k as never);
    out.push(wloz({ id, tytul: `${tytul}: ${k.nazwa} — ${st.naszywki.rozgrywki.nazwa}`, kit, kap: st.opaski(true)!.kapitan, stroj: { herb: k.herbWlasny ?? (kl ? String(HERBY[kl]) : uriHerbuGenerowanego(k)), naszywki: st.projekt, sponsorzy: st.reklamy.naKoszulce } }) as object);
    console.log(`${id}: ${k.nazwa} | ${st.naszywki.rozgrywki.nazwa} | rękaw i opaska: ${st.projekt.prawy[0]?.uri.slice(0, 60)} | barwy ${st.kapitan.tlo?.join("/")}`); };
  ustawZiarno(4242); const sc = (sciezkaId: string, typ: "istniejacy" | "wlasny", poziom: number) => startKariery({ nr: 0, ziarno: 4242, woj: "", sciezkaId, poziom, typ, tryb: "kariera", klubIdx: 0 });
  const slC = SCIEZKI.find((x) => x.id === "slaskie-c-zabrze")!; const sw = sc(slC.id, "wlasny", 99); const w = sw.mojKlub;
  dodaj("kreator_klasaC", "Klub z kreatora, śląska klasa C", sw, w, null);
  dodaj("kreator_klasaC_wyjazd", "Klub z kreatora, komplet wyjazdowy", sw, w, null, { komplet: 1 });
  const s0 = sc(SCIEZKI[0].id, "istniejacy", 1); const po = (n: string) => Object.keys(s0.kluby).find((i) => s0.kluby[i].nazwa === n)!;
  dodaj("lech_dom", "Ekstraklasa", s0, po("Lech Poznań"), null);
  dodaj("lech_wyjazd", "Ekstraklasa, wyjazd", s0, po("Lech Poznań"), null, { komplet: 1 });
  dodaj("podhale_dom", "2. Liga", s0, po("Podhale Nowy Targ"), null);
  dodaj("podhale_puchar", "Puchar", s0, po("Podhale Nowy Targ"), "STS Puchar Polski — 1/16 finału");
  dodaj("lech_B", "Dzianina z lamówką", s0, po("Lech Poznań"), null, { wariant: "B" });
  dodaj("lech_C", "Żakard satynowy", s0, po("Lech Poznań"), null, { wariant: "C" });
  writeFileSync(process.argv[2], JSON.stringify(out)); process.exit(0);
})();
