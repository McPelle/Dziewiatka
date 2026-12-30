// Hale i areny drużyn ze wszystkich lig gry: czy każda jest inna, stała i zgodna z Przepisem 1 (narzedzia/test-obiektow.mjs).
import { nowaGra } from "../../../src/engine/swiat";
import { wczytajDaneGry } from "../../../src/ui/zapis";
import { obiektDruzyny } from "../../../src/engine/futsalPlaza/obiekty";
import { ligaFP } from "../../../src/engine/futsalPlaza/liga";
import { ROZGRYWKI } from "../../../src/engine/futsalPlaza/rozgrywki";
import * as THREE from "three";
import { naruszeniaPrzepisow, odciskiElementow, projektAreny, projektHali } from "../../../src/ui/futsalPlaza/generatorObiektow";
import { wariantHali } from "../../../src/ui/futsalPlaza/hala3d";
import { planAreny } from "../silnik/obraz/areny";
import { planHali } from "../silnik/obraz/hale";
const WOJ = ["dolnośląskie", "kujawsko-pomorskie", "lubelskie", "lubuskie", "łódzkie", "małopolskie", "mazowieckie", "opolskie", "podkarpackie", "podlaskie", "pomorskie", "śląskie", "świętokrzyskie", "warmińsko-mazurskie", "wielkopolskie", "zachodniopomorskie"];
export async function obiekty(): Promise<string[]> {
  await wczytajDaneGry(); const s = nowaGra("Obiekty"), O: string[] = [];
  for (const dysc of ["futsal", "plaza"] as const) {
    const dr = new Map<string, { nazwa: string; miasto: string; poziom: number }>(); for (const r of ROZGRYWKI) if (r.dysc === dysc) for (const w of WOJ) try { for (const d of ligaFP(s, r.kod, 2026, w).druzyny) if (!dr.has(`${d.nazwa}|${d.miasto}`)) dr.set(`${d.nazwa}|${d.miasto}`, { ...d, poziom: r.poziom }); } catch { /* liga bez grupy w tym województwie */ }
    const cale = new Set<string>(), el: Record<string, Set<string>> = {}, malow = { samo: 0, wybieg: 0, trumna: 0, pu: 0 }, tla: Record<string, number> = {}, uklady: Record<string, number> = {}, lawki: Record<string, number> = {}; let zle = 0, rozne = 0, ciasno = 0;
    for (const d of dr.values()) { const o = obiektDruzyny(s, d.nazwa, d.miasto, dysc, d.poziom), p = dysc === "futsal" ? projektHali(o as never) : projektAreny(o as never), p2 = dysc === "futsal" ? projektHali(o as never) : projektAreny(o as never); if (JSON.stringify(p) !== JSON.stringify(p2)) rozne++; zle += naruszeniaPrzepisow(o as never, p).length ? 1 : 0; const k = odciskiElementow(p); cale.add(JSON.stringify(k)); for (const [n, v] of Object.entries(k)) (el[n] ??= new Set()).add(v);
      if (p.rodzaj === "hala") { const m = (p.podloga as { malowanie?: { wybieg: number | null; trumna: number | null } }).malowanie; if (p.podloga.typ === "pu") malow.pu++; else if (!m) malow.samo++; else { if (m.wybieg !== null) malow.wybieg++; if (m.trumna !== null) malow.trumna++; } } else tla[p.otoczenie.tlo] = (tla[p.otoczenie.tlo] ?? 0) + 1; }
    for (const d of dr.values()) { const o = obiektDruzyny(s, d.nazwa, d.miasto, dysc, d.poziom); if (dysc === "futsal") { const P = projektHali(o as never), W = wariantHali(o.nazwa, o.dl, o.szer, o.pojemnosc), U = planHali(o, W, P, () => new THREE.Color(0x336699)); uklady[U?.typ ?? "brak"] = (uklady[U?.typ ?? "brak"] ?? 0) + 1; } else { const U = planAreny(o, projektAreny(o as never))!; uklady[U.uklad] = (uklady[U.uklad] ?? 0) + 1; lawki[U.oslona] = (lawki[U.oslona] ?? 0) + 1; for (const b of U.boki) if (b.rz < 3 || b.rz > 14) ciasno++; } }
    const najw = Math.max(...Object.values(uklady)) / dr.size, n = dr.size, ok = cale.size === n && !zle && !rozne && !ciasno && Object.keys(uklady).length >= 6 && najw < 0.45; O.push(`${ok ? "✓" : "✗"} ${dysc}: ${n} drużyn, różnych obiektów ${cale.size}, niezgodnych z Przepisem 1: ${zle}, zmiennych przy drugim otwarciu: ${rozne} · różnych elementów: ${Object.entries(el).map(([k, v]) => `${k} ${v.size}`).join(", ")}`); O.push(dysc === "futsal" ? `   podłoga: samo drewno ${malow.samo}, malowany wybieg ${malow.wybieg}, pola pod koszami ${malow.trumna}, tworzywo w dwóch kolorach ${malow.pu}` : `   otoczenie: ${Object.entries(tla).map(([k, v]) => `${k} ${v}`).join(", ")}`);
    O.push(`   ${dysc === "futsal" ? "charakter hali" : "układ areny"}: ${Object.entries(uklady).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ")}${dysc === "plaza" ? ` · ławki: ${Object.entries(lawki).map(([k, v]) => `${k} ${v}`).join(", ")}` : ""}`);
  } O.push(...miejsca(s)); return O;
}
/** Morze i molo tylko tam, gdzie są naprawdę; napis na trybunie z miejscowości tej areny. Listy niezależne od tabeli w silnik/obraz/miejsca.ts. */
function miejsca(s: ReturnType<typeof nowaGra>): string[] {
  const WYBRZEZE = "Gdańsk Sopot Gdynia Hel Łeba Ustka Darłowo Kołobrzeg Międzyzdroje Władysławowo Sztutowo Świnoujście Jastarnia Puck Mielno Rewal Nazaré Viareggio".split(" "), MOLA = "Gdańsk Sopot Gdynia Kołobrzeg Międzyzdroje".split(" "), zle: string[] = [], napis: string[] = [], ile: Record<string, number> = {}, widziane = new Set<string>();
  const spr = (naz: string, miasto: string, ziarno: string, o: { nazwa: string; dl: number; szer: number; pojemnosc: number }) => { const p = projektAreny(o as never), t = p.otoczenie.tlo, U = planAreny(o, p); ile[t] = (ile[t] ?? 0) + 1; if ((t === "morze" || t === "promenada") !== WYBRZEZE.includes(miasto)) zle.push(`${naz}: ${miasto} → ${t}`); if (t === "promenada" && !MOLA.includes(miasto)) zle.push(`${naz}: molo w ${miasto}`); if (U?.miasto !== miasto.toLocaleUpperCase("pl")) napis.push(`${naz}: „${U?.miasto}” zamiast ${miasto}`); void ziarno; };
  for (const r of ROZGRYWKI) if (r.dysc === "plaza") for (const w of WOJ) try { for (const d of ligaFP(s, r.kod, 2026, w).druzyny) if (!widziane.has(d.nazwa)) { widziane.add(d.nazwa); const o = obiektDruzyny(s, d.nazwa, d.miasto, "plaza", r.poziom); spr(d.nazwa, d.miasto, "", o as never); } } catch { /* brak ligi w województwie */ }
  const n = widziane.size; for (const [kod, gdzie] of [["pp|plaza|2027", "Gdańsk"], ["mp|ekstra|2027", "Gdańsk"], ["ewc|x|2027", "Nazaré"], ["ebsl|x|2027", "Viareggio"]]) spr(`turniej ${kod}`, gdzie, "", obiektDruzyny(s, `${kod}|${gdzie}`, gdzie, "plaza", 1) as never);
  return [`${zle.length ? "✗" : "✓"} plaża: ${n} aren drużyn i 4 turnieje — morze tylko na wybrzeżu, molo tylko tam, gdzie stoi${zle.length ? `: ${zle.slice(0, 5).join("; ")}` : ""} (${Object.entries(ile).map(([k, v]) => `${k} ${v}`).join(", ")})`, `${napis.length ? "✗" : "✓"} plaża: napis na trybunie z miejscowości areny${napis.length ? `: ${napis.slice(0, 5).join("; ")}` : ""}`];
}

/** Miejscowości drużyn i aren: `--lista`. */
export async function lista(dysc: "futsal" | "plaza"): Promise<string[]> {
  await wczytajDaneGry(); const s = nowaGra("Obiekty"), dr = new Map<string, string>(); for (const r of ROZGRYWKI) if (r.dysc === dysc) for (const w of WOJ) try { for (const d of ligaFP(s, r.kod, 2026, w).druzyny) { const o = obiektDruzyny(s, d.nazwa, d.miasto, dysc, r.poziom); dr.set(d.nazwa, `${d.miasto}\t${o.nazwa}\t${w}\t${o.pojemnosc}`); } } catch { /* brak ligi w województwie */ }
  return [...dr].map(([n, m]) => `${n}\t${m}`).sort((a, b) => a.localeCompare(b, "pl"));
}
