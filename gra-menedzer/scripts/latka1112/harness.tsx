// Lekki podgląd łatki 1.11.2 (bez sceny meczu): oprawa stadionu rozgrywek (engine/oprawaStadionu → ui/three/oprawaStadionu3d)
// na prostym boisku i oficjalne piłki z bliska (ui/three/pilkaTekstura). Budowany przez zrzuty.mjs (esbuild), zrzuty w Chromium.
//   #oprawa=<id>  — dwa ujęcia: plan ogólny z kamery TV i wyjście z tunelu (łuk, postument, koło)
//   #pilki=1      — piłki meczowe z bliska (wersja letnia i zimowa)
import * as THREE from "three";
import { SCIEZKI } from "../../src/data/sciezki";
import { ZPN } from "../../src/engine/zpn";
import { tozsamoscLigi, tozsamoscPucharuPolski, tozsamoscPucharuZpn, tozsamoscSuperpucharu, tozsamoscUefa, type TozsamoscRozgrywek } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import { logoOprawyReprezentacji, tozsamoscReprezentacji } from "../../src/engine/realizmMeczu/oprawaRozgrywek/reprezentacje";
import { planOprawyStadionu, realizacjaTypowa } from "../../src/engine/oprawaStadionu";
import { zbudujOpraweStadionu } from "../../src/ui/three/oprawaStadionu3d";
import { uriLogoOprawy } from "../../src/ui/logoOprawy";
import { pilkaRozgrywek } from "../../src/engine/pilkaRozgrywek";
import { PILKI } from "../../src/engine/pilkaRozgrywek/katalog";
import { pilkaWpisu, rokTurnieju } from "../../src/engine/pilkaRozgrywek/edycje";
import { turniejEliminacji } from "../../src/engine/pilkaRozgrywek/eliminacje";
import { KATALOG, gospodarzeR } from "../../src/engine/naszywkiReprezentacji";
import { podgladPilki } from "../../src/ui/three/pilkaTekstura";
import "../../src/ui/pilkaHerby";
import { pilkaDlaTozsamosci, pilkaFP } from "../../src/engine/pilki";
import { tozsamoscPucharuOkregowego, tozsamoscSuperpucharuUefa } from "../../src/engine/realizmMeczu/oprawaRozgrywek/tozsamosc";

const DL = 105, SZ = 68;
const W = window as unknown as Record<string, unknown>;
const liga = (sc: RegExp, poz: number | RegExp) => { const s = SCIEZKI.find((x) => sc.test(x.nazwa))!; const i = typeof poz === "number" ? poz - 1 : s.ligi.findIndex((l) => poz.test(l.nazwa)); return [s.ligi[i].nazwa, i + 1] as const; };
const zpn = (kod: string) => Object.values(ZPN).find((z) => z.kod === kod)!;
const kadra = (repr: string, skrot: string, nazwa: string, konf: string, org: string, rok: number, faza: string) => {
  const r = { repr, kat: "A", rok, skrot, konf, nazwa, organizator: org } as never;
  return tozsamoscReprezentacji(r, logoOprawyReprezentacji(undefined, r, { id: `${repr}${rok}`, def: /^el/.test(repr) ? "el" : "turniej", skrot, konf, kat: "A", rok, nazwa } as never), faza);
};
const SCEN: Record<string, () => TozsamoscRozgrywek> = {
  ekstraklasa: () => tozsamoscLigi("PKO BP Ekstraklasa", 1),
  "1liga": () => tozsamoscLigi("Betclic 1. Liga", 2),
  "3liga": () => { const [n, p] = liga(/^Śląskie/, 4); return tozsamoscLigi(n, p); },
  "4liga_sla": () => { const [n, p] = liga(/^Śląskie/, 5); return tozsamoscLigi(n, p, false, zpn("SLA")); },
  "4liga_maz": () => { const [n, p] = liga(/^Mazow/, 5); return tozsamoscLigi(n, p, false, zpn("MAZ")); },
  klasaB: () => { const [n, p] = liga(/^Śląskie.*Tychy/, /^Klasa B/); return tozsamoscLigi(n, p, false, zpn("SLA")); },
  puchar_zpn: () => tozsamoscPucharuZpn(zpn("SLA"), "Finał"),
  pp_final: () => tozsamoscPucharuPolski("final"),
  superpuchar: () => tozsamoscSuperpucharu(),
  LM: () => tozsamoscUefa("LM", "ligowa"),
  LE: () => tozsamoscUefa("LE", "ligowa"),
  LK: () => tozsamoscUefa("LK", "ligowa"),
  el_ms: () => kadra("eliminacjeMS", "el. MŚ 2030", "Eliminacje MŚ 2030", "UEFA", "UEFA", 2030, "Grupa G — 5. kolejka"),
  euro: () => kadra("turniejME", "EURO 2028", "EURO 2028", "UEFA", "UEFA", 2028, "Grupa B — 2. kolejka"),
};

function boisko(scena: THREE.Scene) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 664; const x = c.getContext("2d")!;
  for (let i = 0; i < 12; i++) { x.fillStyle = i % 2 ? "#2f7d32" : "#358a37"; x.fillRect((i * c.width) / 12, 0, c.width / 12 + 1, c.height); }
  x.strokeStyle = "#f4f4f4"; x.lineWidth = 3; const sx = c.width / DL, sy = c.height / SZ;
  x.strokeRect(2, 2, c.width - 4, c.height - 4); x.beginPath(); x.moveTo(c.width / 2, 0); x.lineTo(c.width / 2, c.height); x.stroke();
  x.beginPath(); x.ellipse(c.width / 2, c.height / 2, 9.15 * sx, 9.15 * sy, 0, 0, 7); x.stroke();
  for (const s of [0, 1]) x.strokeRect(s ? c.width - 16.5 * sx : 0, c.height / 2 - 20.16 * sy, 16.5 * sx, 40.32 * sy);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(DL + 12, SZ + 12), new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 1 })); m.rotation.x = -Math.PI / 2; m.position.y = -0.01; scena.add(m);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(DL, SZ), new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); p.rotation.x = -Math.PI / 2; scena.add(p);
  // bandy (ciemne) i trybuny (szare bryły) — tło dla oprawy
  const banda = new THREE.MeshStandardMaterial({ color: 0x1a1d22, roughness: 0.7 });
  for (const z of [-(SZ / 2 + 4), SZ / 2 + 4]) { const b = new THREE.Mesh(new THREE.BoxGeometry(DL + 6, 0.9, 0.2), banda); b.position.set(0, 0.45, z); scena.add(b); }
  const tryb = new THREE.MeshStandardMaterial({ color: 0x59606b, roughness: 0.9 });
  const obrysy: { klucz: string; min: THREE.Vector3; max: THREE.Vector3 }[] = [];
  const bryla = (klucz: string, x0: number, x1: number, z0: number, z1: number) => { const g = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 9, z1 - z0), tryb); g.position.set((x0 + x1) / 2, 4.5, (z0 + z1) / 2); scena.add(g); obrysy.push({ klucz, min: new THREE.Vector3(x0, 0, z0), max: new THREE.Vector3(x1, 9, z1) }); };
  bryla("N", -DL / 2 - 4, DL / 2 + 4, -SZ / 2 - 22, -SZ / 2 - 8); bryla("W", -DL / 2 - 22, -DL / 2 - 8, -SZ / 2, SZ / 2); bryla("E", DL / 2 + 8, DL / 2 + 22, -SZ / 2, SZ / 2);
  return obrysy;
}

async function oprawa(id: string) {
  const t = SCEN[id](); const real = realizacjaTypowa(t);
  const czysty = t.rodzaj === "uefa" || t.rodzaj === "superpuchar" || t.rodzaj === "reprezentacja" || (t.rodzaj === "pucharPolski" && /1\/4|1\/2|final/.test(t.klucz));
  const plan = planOprawyStadionu({ t: { ...t, realizacja: real }, czysty, led: true });
  const scena = new THREE.Scene(); scena.background = new THREE.Color(0x9fb8d4);
  scena.add(new THREE.HemisphereLight(0xffffff, 0x445533, 1.6)); const sl = new THREE.DirectionalLight(0xffffff, 2.2); sl.position.set(-30, 60, 40); scena.add(sl);
  const obrysy = boisko(scena);
  let pilka; try { pilka = pilkaRozgrywek?.(t, { nazwa: "Gospodarz" }); } catch { pilka = undefined; }
  let logoUri: string | undefined; try { logoUri = uriLogoOprawy?.((plan as { logo?: never }).logo); } catch { logoUri = undefined; }
  const o3 = zbudujOpraweStadionu(plan, { obrysy, bandyOdl: 4, jakosc: 3, lekka: false, logoUri, pilka, zima: false } as never);
  scena.add(o3.grupa); o3.aktualizuj(1, 9.5, 0.016); // chwila wyjścia drużyn: łuk, postument i koło widoczne
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(640, 400); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
  const ujecia: [THREE.Vector3, THREE.Vector3, number][] = [
    [new THREE.Vector3(0, 16, SZ / 2 + 18), new THREE.Vector3(0, 0, -6), 48], // plan ogólny z kamery TV
    [new THREE.Vector3(0, 9.5, 12.5), new THREE.Vector3(0, 0.4, 0), 55], // baner na kole
    [new THREE.Vector3(-1.5, 2.0, SZ / 2 - 6.5), new THREE.Vector3(1.4, 1.7, SZ / 2 + 0.6), 56], // tunel: łuk i postument
    [new THREE.Vector3(0, 3.2, -SZ / 2 + 13), new THREE.Vector3(0, 2.6, -(SZ / 2 + 5)), 62], // naprzeciw kamery: tablica, flagi
  ];
  await new Promise((ok) => setTimeout(ok, 1800)); // obraz logo (async) w atlasie plansz i na kole
  const out = document.createElement("canvas"); out.width = 1280; out.height = 852; const x = out.getContext("2d")!;
  x.fillStyle = "#0b1622"; x.fillRect(0, 0, out.width, out.height);
  ujecia.forEach(([p, c, fov], i) => { const cam = new THREE.PerspectiveCamera(fov, 640 / 400, 0.1, 500); cam.position.copy(p); cam.lookAt(c); r.render(scena, cam); x.drawImage(r.domElement, (i % 2) * 640, 52 + Math.floor(i / 2) * 400); });
  x.fillStyle = "#fff"; x.font = "bold 20px sans-serif"; x.fillText(`${t.nazwaStadion ?? t.krotka}`, 12, 24);
  x.font = "13px sans-serif"; x.fillStyle = "#b9c4d0";
  const el = [plan.tablicaCentralna && "tablica", plan.luk && "łuk", plan.postument && (plan.postument.co === "trofeum" ? "trofeum" : "postument z piłką"), plan.koloSrodkowe && "baner na kole", plan.flagi.length && `flagi ×${plan.flagi.length}`, plan.owijki && "owijki", plan.kubiki && "kubiki", plan.stolTrofeum && "stół z trofeum"].filter(Boolean).join(" · ") || "brak oprawy rozgrywek (tylko bandy klubu — jak w rzeczywistości)";
  x.fillText(`${el}${pilka ? `   │   piłka: ${pilka.marka.nazwa} ${pilka.model}` : ""}`, 12, 44);
  document.body.innerHTML = ""; out.style.display = "block"; document.body.appendChild(out);
  W.__gotowe = true;
}

async function pilki() {
  const lista: [string, TozsamoscRozgrywek, boolean][] = [
    ["PKO BP Ekstraklasa", SCEN.ekstraklasa(), false], ["Betclic 1. Liga", SCEN["1liga"](), false], ["Betclic 3. Liga", SCEN["3liga"](), false], ["Klasa B (gospodarz)", SCEN.klasaB(), false],
    ["STS Puchar Polski (gospodarz)", tozsamoscPucharuPolski("1/8"), false], ["Liga Mistrzów", SCEN.LM(), false], ["Finał LM 2027", tozsamoscUefa("LM", "final"), false], ["Liga Europy", SCEN.LE(), false],
    ["Liga Konferencji", SCEN.LK(), false], ["Mistrzostwa Świata", kadra("turniejMS", "MŚ 2030", "Mistrzostwa Świata 2030", "FIFA", "FIFA", 2030, "Grupa A — 1. kolejka"), false],
    ["MŚ — finał", kadra("turniejMS", "MŚ 2030", "Mistrzostwa Świata 2030", "FIFA", "FIFA", 2030, "Finał"), false], ["EURO", SCEN.euro(), false], ["Liga Narodów", kadra("ligaNarodow", "LN 2026/27", "Liga Narodów 2026/27", "UEFA", "UEFA", 2026, "Dywizja A"), false],
    ["IV liga mazowiecka", SCEN["4liga_maz"](), false], ["MŚ — zimowa", kadra("turniejMS", "MŚ 2030", "Mistrzostwa Świata 2030", "FIFA", "FIFA", 2030, "Grupa A — 1. kolejka"), true], ["Ekstraklasa — zimowa", SCEN.ekstraklasa(), true],
  ];
  document.body.innerHTML = `<div id="g" style="display:grid;grid-template-columns:repeat(4,300px);gap:10px;padding:12px;background:#0b1622;font-family:sans-serif"></div>`;
  const g = document.getElementById("g")!;
  for (const [tyt, t, zima] of lista) {
    const p = pilkaRozgrywek(t, { nazwa: "Klub testowy" }); const uri = await podgladPilki(p, zima, 240);
    const d = document.createElement("div"); d.style.cssText = "background:#16222e;border-radius:8px;padding:8px;text-align:center;color:#fff";
    d.innerHTML = `<img src="${uri}" width="200" height="200"/><div style="font-weight:700;font-size:14px">${tyt}</div><div style="font-size:12px;color:#b9c4d0">${p.marka.nazwa} ${p.model}${zima ? " (zimowa)" : ""}</div>`;
    g.appendChild(d);
  }
  W.__gotowe = true;
}

/** Arkusze 2.2.0: każda piłka z dwóch stron (logo marki · znak rozgrywek) — przez te same tożsamości co mecz. */
async function arkusz(co: string) {
  const L: [string, ReturnType<typeof pilkaRozgrywek>][] = []; const dodP = (n: string, p: ReturnType<typeof pilkaRozgrywek>) => L.push([n, p]); const dod = (n: string, t: TozsamoscRozgrywek) => L.push([n, pilkaRozgrywek(t, { nazwa: "Klub testowy" })]);
  for (const z of co === "centralne" || co === "warianty" || co.startsWith("szczeble-") ? [] : Object.values(ZPN)) {
    if (co === "liga") { const s = SCIEZKI.find((x) => x.ligi.some((l, i) => i > 3 && tozsamoscLigi(l.nazwa, i + 1).zpn === z.kod)); const i = s ? s.ligi.findIndex((l, k) => k > 4 && /okr/i.test(l.nazwa)) : -1; if (s) dod(s.ligi[i < 0 ? 4 : i].nazwa, tozsamoscLigi(s.ligi[i < 0 ? 4 : i].nazwa, (i < 0 ? 4 : i) + 1, false, z)); }
    else if (co === "puchar") { dod(`Puchar ${z.skrot ?? z.kod}`, tozsamoscPucharuZpn(z, "Półfinał")); dod(`Superpuchar ${z.skrot ?? z.kod}`, tozsamoscSuperpucharu(z)); }
  }
  if (co === "warianty") for (const kod of ["WLKP", "MAZ", "SWK", "SLA", "POM", "MZPN"]) { const z = zpn(kod), p = pilkaRozgrywek(tozsamoscPucharuZpn(z, "Półfinał"), {}); L.push([`${z.mian}: sam herb, bez napisu`, { ...p, napis: undefined, herby: [{ nazwa: z.mian }] }], [`${z.mian}: sama marka i barwy`, { ...p, napis: undefined, herby: [] }]); } // porównanie do decyzji
  if (co.startsWith("szczeble-")) { const z = zpn(co.slice(9)), byly = new Set<string>(); for (const s of SCIEZKI) s.ligi.forEach((l, i) => { if (i < 4) return; const id = tozsamoscLigi(l.nazwa, i + 1, false, z), k = JSON.stringify((id as { logo?: unknown }).logo ?? ""); if (tozsamoscLigi(l.nazwa, i + 1).zpn !== z.kod || byly.has(`${i}${k}`)) return; byly.add(`${i}${k}`); if (L.length < 24) dod(l.nazwa, id); }); } // każdy szczebel i podokręg związku
  if (co === "centralne") {
    dod("Ekstraklasa", SCEN.ekstraklasa()); dod("1. Liga", SCEN["1liga"]()); dod("3. Liga", SCEN["3liga"]()); dod("STS Puchar Polski", tozsamoscPucharuPolski("1/8")); dod("STS Puchar Polski — finał", tozsamoscPucharuPolski("final")); dod("Superpuchar Polski", tozsamoscSuperpucharu());
    dod("Liga Mistrzów", SCEN.LM()); dod("Liga Europy", SCEN.LE()); dod("Liga Konferencji", SCEN.LK()); dod("Superpuchar Europy", tozsamoscSuperpucharuUefa(2026)); { const z = zpn("PKR"); dod("Puchar podokręgu (Podkarpacie)", tozsamoscPucharuOkregowego(z, "Rzeszów")); }
    for (const [n, dysc, poziom, faza] of [["Futsal Ekstraklasa", "futsal", 1, "liga"], ["1. Liga Futsalu", "futsal", 2, "liga"], ["2. Liga Futsalu", "futsal", 3, "liga"], ["Puchar Polski w futsalu", "futsal", 1, "puchar"], ["Superpuchar w futsalu", "futsal", 1, "superpuchar"], ["Ekstraklasa beach soccera", "plaza", 1, "liga"], ["1. Liga beach soccera", "plaza", 2, "liga"], ["Beach soccer — finał MP", "plaza", 1, "final"], ["Puchar Polski beach soccera", "plaza", 1, "puchar"]] as const) L.push([n, pilkaFP({ dysc, poziom, nazwa: n, klucz: `${dysc}|x`, faza })]);
  }
  // kadry (PL5): turniej i eliminacje do niego — ta sama piłka; nowe wzory na barwach MŚ
  if (co === "kadry") for (const [el, lata] of [["fifa:elMs", 2224], ["afc:elPa", 2051], ["caf:elPna", 2049], ["concacaf:elGc", 2047], ["ofc:elNc", 2052], ["uefa:elU17", 2045], ["fifa:elMsF", 2048], ["fifa:elMsP", 2047]] as const) {
    const w = KATALOG.find((x) => x.klucz === el)!, c = turniejEliminacji(w)!, rok = rokTurnieju(c, lata), gosp = gospodarzeR(c, rok); L.push([`${c.nazwa} ${rok} (${gosp.join(", ")})`, pilkaWpisu(undefined, c, rok, gosp)], [`Eliminacje: ${w.nazwa}`, pilkaWpisu(undefined, w, rok, [])]);
  }
  // PL7: ta sama rozgrywka w kolejnych sezonach i wszystkie szczeble jednego związku — każda piłka inna
  const gr = (sezon: number) => ({ sezon, kluby: {} }) as never;
  if (co === "sezony") { for (const r of [2027, 2028, 2029, 2030]) dodP(`Ekstraklasa ${r}/${(r + 1) % 100}`, pilkaDlaTozsamosci(gr(r), SCEN.ekstraklasa())); for (const r of [2027, 2028, 2029, 2030]) dodP(`Liga Mistrzów ${r}/${(r + 1) % 100}`, pilkaDlaTozsamosci(gr(r), SCEN.LM())); for (const r of [2027, 2028]) for (const l of ["1liga", "3liga"]) dodP(`${l} ${r}`, pilkaDlaTozsamosci(gr(r), SCEN[l]()));
    const w = KATALOG.find((x) => x.klucz === "concacaf:gc")!; for (const r of [2047, 2049, 2051, 2053]) dodP(`Złoty Puchar ${r} (${gospodarzeR(w, r).join(", ")})`, pilkaWpisu(undefined, w, r, gospodarzeR(w, r))); }
  if (co.startsWith("dna-")) { const z = zpn(co.slice(4)), byly = new Set<string>(); for (const s of SCIEZKI) s.ligi.forEach((l, i) => { if (i < 4 || tozsamoscLigi(l.nazwa, i + 1).zpn !== z.kod) return; const p = pilkaDlaTozsamosci(gr(2026), tozsamoscLigi(l.nazwa, i + 1)); const k = p.dna?.k ?? p.id; if (byly.has(k) || L.length > 13) return; byly.add(k); dodP(l.nazwa, p); }); dodP("Puchar", pilkaDlaTozsamosci(gr(2026), tozsamoscPucharuZpn(z, "Półfinał"))); dodP("Superpuchar", pilkaDlaTozsamosci(gr(2026), tozsamoscSuperpucharu(z))); }
  if (co === "wzory") for (const wzor of ["trojfala", "skrzydla", "szprychy", "romby", "geometria", "linie", "zellij", "klasyczny"] as const) L.push([wzor, { ...pilkaRozgrywek(SCEN.ekstraklasa(), {}), napis: undefined, herby: [], wzor, barwy: PILKI.MS.barwy }]);
  document.body.innerHTML = `<div id="g" style="display:grid;grid-template-columns:repeat(4,412px);gap:10px;padding:12px;background:#0b1622;font-family:sans-serif"></div>`; const g = document.getElementById("g")!;
  for (const [n, p] of L) { const a = await podgladPilki(p, false, 400, 0), c = await podgladPilki(p, false, 400, 0.25), d = document.createElement("div"); d.style.cssText = "background:#dfe4ea;border-radius:8px;padding:6px;text-align:center;color:#111"; d.innerHTML = `<img src="${a}" width="198" height="198"/><img src="${c}" width="198" height="198"/><div style="font-weight:700;font-size:14px">${n}</div><div style="font-size:12px;color:#445">${p.marka.nazwa} ${p.model} · ${p.wzor}</div>`; g.appendChild(d); }
  W.__gotowe = true;
}

const h = new URLSearchParams(location.hash.slice(1));
(h.get("oprawa") ? oprawa(h.get("oprawa")!) : h.get("pilki") && h.get("pilki") !== "1" ? arkusz(h.get("pilki")!) : pilki()).catch((e) => { document.body.innerText = String(e?.stack ?? e); W.__gotowe = true; });
