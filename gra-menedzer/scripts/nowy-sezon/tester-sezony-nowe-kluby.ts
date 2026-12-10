// TESTER WIELOSEZONOWY NOWYCH KLUBÓW (#1160) — prawdziwe ścieżki województw, kilka sezonów samym „Dalej” (dalejDzien +
// nowySezon), pula z src/data/noweKluby.ts (albo z plików `nowe-kluby pula` przez --pule <katalog>).
//   npx tsx scripts/nowy-sezon/tester-sezony-nowe-kluby.ts [--woj opolskie,śląskie] [--sezony 3] [--ziarno 1160] [--pule <katalog>] [--sciezka id,…]
//
//  S1 liczebność: każda liga ścieżki po przejściu sezonu ma tyle drużyn, ile na starcie (regulaminowa liczebność ZPN)
//  S2 nowe kluby z puli: 0–3 na sezon, tylko w najniższej klasie ścieżki (klasa B/C, gdzie nie ma — A)
//  S3 nazwa: zawiera prawdziwą miejscowość z puli województwa, nie jest nazwą klubu z danych gry (ani nazwą bez formy
//     prawnej), człon nie powtarza prawdziwego klubu tej miejscowości; bez polityki i treści obraźliwych
//  S4 adres: województwo, miejscowość, ulica i kod z puli
//  S5 herb: własny SVG (data URI), bez textPath, tło tylko wewnątrz tarczy (clip-path)
//  S6 awanse/spadki: żaden klub w dwóch ligach, każdy klub ligi istnieje i nie jest poza piramidą
import "../testy-gry/srodowisko";
import { existsSync, readFileSync } from "fs";
import { join } from "path";
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko";

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
let ok = 0, zle = 0; const ostrz: string[] = [];
const T = (id: string, nazwa: string, w: boolean, sz = "") => { if (w) ok++; else { zle++; console.log(`✗ ${id} ${nazwa}${sz ? " — " + sz : ""}`); } };
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/\s+/g, " ").trim();
// słowa niedopuszczalne w nazwie klubu (polityka, obraźliwe) — kontrola bezpieczeństwa generatora nazw
const ZAKAZANE_SLOWA = new Set(["pis", "po", "psl", "sld", "ss", "nsdap", "upa", "kod"]);
const ZAKAZANE_RDZENIE = /^(konfederacj|lewic|partia|partyj|narodowc|komunis|stalin|hitler|nazi|faszy|kurw|chuj|pierd|jeba|jebn|cwel|pedal|zyd|cygan|murzyn|bandera|putin|tusk|kaczyn|duda|trzaskowsk|mentzen|braun)/;
const ZAKAZANE = { test: (t: string) => t.split(/[\s-]+/).some((w) => ZAKAZANE_SLOWA.has(w) || ZAKAZANE_RDZENIE.test(w)) };

async function main() {
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const D = await import("../../src/data/noweKluby");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { wojLigi } = await import("../../src/engine/regiony");
  const { wszystkieKlubyDanych } = await import("../../src/engine/generatorPrzynaleznosci");
  const { czlonNazwy, czlonyPrawdziwych, nazwaZMiejscowoscia } = await import("../../src/engine/generatorNowychKlubow");

  const kat = arg("pule");
  if (kat) for (const f of existsSync(kat) ? require("fs").readdirSync(kat) as string[] : []) {
    const p = join(kat, f);
    if (/^pula_.*\.json$/.test(f)) { const j = JSON.parse(readFileSync(p, "utf8")); if (j.pula?.length && !D.PULA_MIEJSCOWOSCI[j.woj]?.length) D.PULA_MIEJSCOWOSCI[j.woj] = j.pula; }
    if (/^boiska_.*\.json$/.test(f)) Object.assign(D.OSM_BOISK_NOWYCH, JSON.parse(readFileSync(p, "utf8")));
  }
  const woje = arg("woj")?.split(",") ?? Object.keys(D.PULA_MIEJSCOWOSCI);
  const sezony = Number(arg("sezony") ?? 3), ziarno = Number(arg("ziarno") ?? 1160);
  const prawdziweNazwy = new Set(wszystkieKlubyDanych().map((d) => norm(d.nazwa)));
  const bezFormy = (n: string) => norm(n.replace(/^(LKS|GKS|KS|UKS|LZS|GLKS|MKS|TS|AP|SKS|KP|GLZS|LUKS)\s+/, ""));
  const prawdziweBezFormy = new Set(wszystkieKlubyDanych().map((d) => bezFormy(d.nazwa)));
  const podsumowanie: string[] = [];

  for (const [wi, woj] of woje.entries()) {
    const pula = D.PULA_MIEJSCOWOSCI[woj];
    if (!pula?.length) { T("S0", `${woj}: pula`, false, "brak puli"); continue; }
    const poM = new Map(pula.map((e) => [e.m, e]));
    // ścieżka województwa (deterministycznie: kolejna dla kolejnych ziaren), najniższa klasa = klasa A/B/C
    const sc = (SCIEZKI as { id: string; ligi: unknown[] }[]).filter((x) => { const l = x.ligi[x.ligi.length - 1] as string | { nazwa: string }; return wojLigi(typeof l === "string" ? l : l.nazwa)?.[0] === woj; });
    if (!sc.length) { T("S0", `${woj}: ścieżka`, false); continue; }
    const wskazana = arg("sciezka")?.split(",").map((id) => sc.find((x) => x.id === id)).find(Boolean); // --sciezka id[,id] — konkretna grupa
    const sciezka = wskazana ?? sc[(ziarno + wi) % sc.length];
    ustawZiarno(ziarno + wi);
    const s = nowaGra("Tester #1160 sezony", sciezka as never);
    let ost = s.ligi.length - 1;
    // gracz w środku ścieżki (najniższa klasa zostaje w rękach AI — tam pojawiają się nowe kluby)
    rozpocznijKariere(s, s.ligi[Math.max(0, ost - 2)].kluby[0]);
    const nowiWoj: string[] = [], wyzej: string[] = [], zastepcze: string[] = []; let fallback = 0; const naSezon: number[] = [];
    for (let sez = 0; sez < sezony; sez++) {
      const rozm = s.ligi.map((l) => l.kluby.length);
      const przed = new Set(Object.keys(s.kluby));
      let dni = 0;
      try {
        while (!s.koniecSezonu && dni < 520) {
          if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); continue; }
          dalejDzien(s); dni++;
        }
        nowySezon(s);
      } catch (e) { T("S0", `${woj} sezon ${sez + 1}: przebieg bez wyjątku`, false, (e as Error).stack?.split("\n").slice(0, 4).join(" | ")); break; }
      T("S0", `${woj} sezon ${sez + 1}: koniec sezonu`, dni < 520, `${dni} dni`);
      // reorganizacja ZPN (np. Podkarpacki ZPN 2027/28: nowa V liga, klasa B pod klasą A) — nowa najniższa grupa jest
      // zakładana od zera, więc limit 0–3 zgłoszeń na sezon nie obowiązuje w sezonie zmiany struktury
      const zmianaStruktury = s.ligi.length !== rozm.length;
      ost = s.ligi.length - 1;
      // S1 liczebność
      s.ligi.forEach((l, i) => T("S1", `${woj} ${l.nazwa}: liczebność ${rozm[i]} → ${l.kluby.length}`, l.kluby.length === (s.rozmiaryStart?.[i] ?? rozm[i])));
      // S6 spójność awansów/spadków
      const wszystkie = s.ligi.flatMap((l) => l.kluby);
      T("S6", `${woj} sezon ${sez + 1}: żaden klub w dwóch ligach`, new Set(wszystkie).size === wszystkie.length);
      T("S6", `${woj} sezon ${sez + 1}: kluby lig istnieją i są w piramidzie`, wszystkie.every((id) => s.kluby[id] && !s.kluby[id].pozaPiramida));
      // S2 nowe kluby
      const nowe = Object.keys(s.kluby).filter((id) => !przed.has(id)).map((id) => s.kluby[id]);
      const zPuli = nowe.filter((k) => k.adresUrzedowy);
      for (const k of nowe.filter((k) => !k.adresUrzedowy && !k.prawdziwy)) {
        const poz = s.ligi.findIndex((l) => l.kluby.includes(k.id));
        if (poz === ost) { fallback++; zastepcze.push(`${k.nazwa}${k.zalozony ? ` (zał. ${k.zalozony})` : ""}`); } else if (poz >= 0) wyzej.push(`${k.nazwa} (${s.ligi[poz].nazwa})`);
      }
      naSezon.push(zPuli.length);
      T("S2", `${woj} sezon ${sez + 1}: 0–3 nowe kluby z puli (${zPuli.length})`, zPuli.length <= 3 || zmianaStruktury, zmianaStruktury ? "reorganizacja szczebli" : "");
      for (const k of zPuli) {
        nowiWoj.push(`${k.nazwa} (${k.adres})`);
        T("S2", `${k.nazwa}: w najniższej klasie ścieżki`, s.ligi[ost].kluby.includes(k.id) || k.pozaPiramida === true || zmianaStruktury, `poziom ${k.poziom}`); // reorganizacja: zgłoszony do dawnej najniższej klasy
        const e = poM.get(k.miasto);
        // S3 nazwa
        T("S3", `${k.nazwa}: miejscowość z puli ${woj}`, !!e);
        T("S3", `${k.nazwa}: nazwa zawiera miejscowość`, nazwaZMiejscowoscia(k.nazwa, k.miasto));
        T("S3", `${k.nazwa}: nie istnieje wśród klubów z danych gry`, !prawdziweNazwy.has(norm(k.nazwa)) && !prawdziweBezFormy.has(bezFormy(k.nazwa)));
        T("S3", `${k.nazwa}: człon nie powtarza prawdziwego klubu miejscowości`, !czlonyPrawdziwych(s, k.miasto, woj).has(czlonNazwy(k.nazwa, k.miasto)));
        T("S3", `${k.nazwa}: bez polityki i treści obraźliwych`, !ZAKAZANE.test(czlonNazwy(k.nazwa, k.miasto)));
        // S4 adres
        const a = k.adresUrzedowy!;
        T("S4", `${k.nazwa}: adres w województwie i miejscowości z puli`, a.woj === woj && a.miejscowosc === k.miasto, k.adres);
        if (e && a.ulica) T("S4", `${k.nazwa}: ulica z puli`, e.ulice.includes(a.ulica), a.ulica);
        if (e) T("S4", `${k.nazwa}: kod z puli`, a.kod === e.kod || e.obiekty.some((o) => o.kod === a.kod), a.kod);
        // S5 herb
        const b64 = k.herbWlasny?.split(",")[1];
        const svg = b64 ? new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))) : "";
        const tloPoza = svg.replace(/<clipPath[\s\S]*?<\/clipPath>/g, "").replace(/<g clip-path="[^"]+">[\s\S]*?<\/g>/g, "").match(/<rect[^>]*width="200"[^>]*height="240"/);
        T("S5", `${k.nazwa}: herb SVG bez tła i textPath`, svg.startsWith("<svg") && !svg.includes("textPath") && !tloPoza);
      }
    }
    podsumowanie.push(`${woj} [${sciezka.id}] ${s.ligi[ost].nazwa}: nowe z puli na sezon ${naSezon.join("/")}, zastępcze spoza puli ${fallback}${nowiWoj.length ? "\n    " + nowiWoj.join("\n    ") : ""}`);
    if (wyzej.length) ostrz.push(`${woj}: luki wyżej uzupełnione dotychczasowym modelem (nie #1160): ${wyzej.join(", ")}`);
    if (fallback) ostrz.push(`${woj}: w najniższej klasie ${fallback} nowych obiektów klubów spoza puli (reaktywacje, rezerwy, uzupełnienia z okręgu): ${zastepcze.join(", ")}`);
  }
  przywrocLosowosc();
  console.log("\n" + podsumowanie.join("\n"));
  if (ostrz.length) console.log("\nUwagi:\n  " + ostrz.join("\n  "));
  console.log(`\nNowe kluby (#1160) — ${sezony} sezony: ${ok} OK, ${zle} BŁĘDÓW`);
  process.exit(zle ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
