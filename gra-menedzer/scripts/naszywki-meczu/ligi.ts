// Naszywka ligowa na prawym rękawie dla KAŻDEJ ligi 16 województw (Ekstraklasa → najniższa klasa, wszystkie grupy i podokręgi):
//  • logo ligi — oryginalny emblemat tej ligi / grupy / podokręgu (assets/ligi: logaLigGen, wzory szczebla, klucze l4/okr/a/b);
//  • logo ZPN — liga bez własnego logo: oryginalny znak wojewódzkiego ZPN (zpnPom, zpnSla, …);
//  • tekst — brak obrazu (błąd: każda liga ma mieć naszywkę z prawdziwym logo).
// „Losowy region” (fikcyjna ścieżka bez województwa) nie ma prawdziwego ZPN — plakietka tekstowa, liczona osobno.
// Sprawdza też, że każdy z 16 ZPN ma plik logo w zasobach.   npx tsx scripts/naszywki-meczu/ligi.ts [--lista]
import "../testy-gry/srodowisko";
import "./atrapaRN";
import fs from "node:fs";
import path from "node:path";
import { SCIEZKI } from "../../src/data/sciezki";
import { nazwaLigi } from "../../src/data/nazwyLigOficjalne";
import { wojLigi } from "../../src/engine/regiony";
import { naszywkiDlaRozgrywek } from "../../src/engine/generatorNaszywek";
import { naszywkiProjektu } from "../../src/ui/naszywkiObraz";
import { kluczLogoLigi } from "../../src/ui/logoKlucz";
import { LOGA_LIG_GEN, LOGA_LIG_WZORY } from "../../src/ui/logaLigGen";

const LISTA = process.argv.includes("--lista");
const ligi = new Map<string, { poziom: number; woj: string }>();
for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => { if (!ligi.has(l.nazwa)) ligi.set(l.nazwa, { poziom: i + 1, woj: i < 4 ? "centralne" : wojLigi(l.nazwa)?.[0] ?? "?" }); });
const s = { ligi: [], kluby: {}, sezon: 2026 } as never;
const wynik: Record<string, { liga: number; zpn: number; centralne: number; tekst: number }> = {};
const bez: string[] = [];
for (const [n, { poziom, woj }] of ligi) {
  const r = { rodzaj: "liga" as const, poziom, nazwaLigi: n, nazwa: nazwaLigi(n), sezon: 2026, organizator: "ZPN" };
  const nm = naszywkiDlaRozgrywek(s, r as never, "x");
  const gl = nm.naszywki.find((x) => x.miejsce === "rekawPrawy"), p = naszywkiProjektu(nm).prawy[0];
  const w = (wynik[woj] ??= { liga: 0, zpn: 0, centralne: 0, tekst: 0 });
  let rodz: "liga" | "zpn" | "centralne" | "tekst";
  if (!gl || !p) rodz = "tekst";
  else if (gl.emblemat.typ === "zasob") rodz = "centralne";
  else if (gl.emblemat.typ === "liga") {
    const wlasne = LOGA_LIG_GEN?.[n] || (LOGA_LIG_WZORY ?? []).some(([re]) => re.test(n));
    const k = kluczLogoLigi(n, poziom);
    rodz = p.uri.startsWith("data:image/svg") ? "tekst" : wlasne || (k && !k.startsWith("zpn")) ? "liga" : k ? "zpn" : "tekst";
  } else rodz = "tekst";
  w[rodz]++;
  if (rodz === "tekst" && woj !== "?") bez.push(`${woj} · ${n} (poziom ${poziom})`);
  if (LISTA) console.log(`${rodz.padEnd(9)} ${woj.padEnd(20)} ${n}  →  ${gl?.nazwa ?? "—"}`);
}
console.log("województwo".padEnd(22) + "logo ligi  logo ZPN  centralne  bez logo");
let suma = { liga: 0, zpn: 0, centralne: 0, tekst: 0 };
for (const [w, x] of Object.entries(wynik).sort()) { console.log(`${w.padEnd(22)}${String(x.liga).padStart(9)}${String(x.zpn).padStart(10)}${String(x.centralne).padStart(11)}${String(x.tekst).padStart(10)}`); suma = { liga: suma.liga + x.liga, zpn: suma.zpn + x.zpn, centralne: suma.centralne + x.centralne, tekst: suma.tekst + x.tekst }; }
console.log(`${"RAZEM".padEnd(22)}${String(suma.liga).padStart(9)}${String(suma.zpn).padStart(10)}${String(suma.centralne).padStart(11)}${String(suma.tekst).padStart(10)}   (lig: ${ligi.size})`);
// pliki logo 16 ZPN
const ZPN_KLUCZE = ["zpnDol", "zpnKp", "zpnLbl", "zpnLub", "zpnLdz", "zpnMal", "zpnMaz", "zpnOpo", "zpnPkr", "zpnPod", "zpnPom", "zpnSla", "zpnSwk", "zpnWm", "zpnWlkp", "zpnZach"];
const zrodlo = fs.readFileSync(path.join(__dirname, "../../src/ui/LogoLigi.tsx"), "utf8");
const brakZpn = ZPN_KLUCZE.filter((k) => { const m = zrodlo.match(new RegExp(`\\b${k}: require\\("([^"]+)"\\)`)); return !m || !fs.existsSync(path.join(__dirname, "../../src/ui", m[1])); });
console.log(`logo 16 ZPN w zasobach: ${16 - brakZpn.length}/16${brakZpn.length ? ` — brak: ${brakZpn.join(", ")}` : ""}`);
if (wynik["?"]) console.log(`region losowy (fikcyjny, bez województwa): ${wynik["?"].tekst} lig z plakietką tekstową — nie ma prawdziwego ZPN`);
if (bez.length) console.log("ligi bez logo:\n  " + bez.slice(0, 40).join("\n  "));
process.exit(bez.length || brakZpn.length ? 1 : 0);
