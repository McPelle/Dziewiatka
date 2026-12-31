// 2.2.0 UBIÓR (zasada gracza 29.12): rękawice bramkarskie — żaden bramkarz nie ma takiej pary jak inny (cały świat gry), zawsze marka i imię albo
// nazwisko na rzepie, ta sama para w meczu i na karcie „Sprzęt”, wyraźna różnica między bramkarzami meczu.   npx tsx scripts/ubior/tester.ts rekawice
import { nowaGra } from "../../src/engine/swiat";
import { rejestrujKlubSprzetu, rejestrujSwiatSprzetu, rekawiceZRejestru } from "../../src/engine/generatorKorkow";
import { graWRekawicachFP, roznicaRekawic, type Rekawice } from "../../src/engine/generatorKorkow/akcesoria";
import { ubiorZawodnika } from "../../src/engine/generatorUbioru";
import { kontrastRekawiczek, KONTRAST_REKAWICZEK } from "../../src/engine/generatorUbioru/rekawiczki";

/** Ta sama para: identyczna albo druga wersja modelu — wierzch zamieniony z jednym z kolorów TEJ pary, wzór, krój i kształt bez zmian. */
const ta = (r: Rekawice, u: { kolor: string; detale?: Rekawice["detale"] }) => { const D = u.detale; if (!D) return false; const k = (c: string, d: Rekawice["detale"]) => [c, d.mankiet, d.czubki, d.szew, d.pasek].sort().join(), f = (d: Rekawice["detale"]) => [d.wzor, d.piastka, d.dlMankietu, d.ksztalt, d.usztywnienia].join(); return k(r.kolor, r.detale) === k(u.kolor, D) && f(r.detale) === f(D); };

export function sprawdzRekawice(ok: (w: boolean, opis: string) => void): string {
  const s = nowaGra("Rękawice"), R = new Map<string, Rekawice>(), odc = new Map<string, string>(), st = { koszulka: "#16a34a", dodatek: "#111111", spodenki: "#111111", getry: "#16a34a" }; let dubli = 0, bezNap = 0, inne = 0, dlugi = "";
  rejestrujSwiatSprzetu(s as never, new Date(s.sezon, 7, 15));
  const br = Object.values(s.kluby).flatMap((k) => (k.zawodnicy ?? []).map((id) => ({ z: s.zawodnicy[id], k })).filter(({ z }) => z?.poz === "BR"));
  for (const { z, k } of br) { const r = rekawiceZRejestru({ id: z.id, dna: z.dna, wiek: z.wiek, poziom: k.poziom, kraj: z.kraj, bramkarz: true }, { sezon: s.sezon }); R.set(z.id, r); const kto = odc.get(r.odcisk); if (kto && kto !== z.id) dubli++; odc.set(r.odcisk, z.id);
    const u = ubiorZawodnika({ id: z.id, dna: z.dna, wiek: z.wiek, imie: z.imie, nazwisko: z.nazwisko, numer: z.numer, kraj: z.kraj }, { temp: 14, poziom: k.poziom, organizator: "PZPN" }, st, "bramkarz").rekawiczki; // droga meczu
    // reguła generatora: gdy ŻADEN kolor pary nie odcina się od rękawa, wierzch dostaje inny kolor (reszta pary bez zmian)
    const bezWyjscia = [r.kolor, r.detale.mankiet, r.detale.czubki, r.detale.szew, r.detale.pasek].every((c) => kontrastRekawiczek(c, [st.koszulka]) < KONTRAST_REKAWICZEK);
    if (u?.marka !== r.marka.nazwa || (!ta(r, u) && !(bezWyjscia && u.detale?.wzor === r.detale.wzor)) || u.kroj !== r.kroj) inne++;
    const im = z.imie.trim().toLocaleUpperCase("pl"), na = z.nazwisko.trim().toLocaleUpperCase("pl"); if (!u?.napis || !u.marka || (u.napis !== im && u.napis !== na)) bezNap++; else if (u.napis.length > dlugi.length) dlugi = u.napis; }
  // skala: 6000 osób z DNA (przyszłe roczniki, juniorzy, akademie) — nadal bez powtórek
  { const O2 = new Set<string>(); let p2 = 0; for (let i = 0; i < 6000; i++) { const x = rekawiceZRejestru({ id: `jr${i}`, dna: (i * 2654435761) >>> 0, wiek: 15 + (i % 20), poziom: 1 + (i % 9), kraj: i % 5 ? "POL" : "ESP", bramkarz: true }, { sezon: s.sezon }).odcisk; if (O2.has(x) || odc.has(x)) p2++; O2.add(x); } ok(p2 === 0, `powtórki w 6000 dodatkowych bramkarzy: ${p2}`); }
  ok(br.length > 300, `za mało bramkarzy: ${br.length}`); ok(dubli === 0, `powtórzone pary: ${dubli} z ${br.length}`); ok(inne === 0, `inna para w meczu niż na karcie: ${inne}`); ok(bezNap === 0, `bez marki albo imienia / nazwiska na rzepie: ${bezNap}`);
  // mecze: każdy z każdym w lidze (pierwsi bramkarze) i bramkarze jednego klubu
  let par = 0, min = 99, slabe = 0; const kl = Object.values(s.kluby), gk = (k: (typeof kl)[0]) => (k.zawodnicy ?? []).filter((id) => s.zawodnicy[id]?.poz === "BR"), para = (a: string, b: string) => { const A = R.get(a), B = R.get(b); if (!A || !B) return; par++; const d = roznicaRekawic(A, B); min = Math.min(min, d); if (d < 3) slabe++; };
  for (let p = 1; p <= 9; p++) { const L = kl.filter((k) => k.poziom === p).slice(0, 40); L.forEach((a, i) => { const g = gk(a); for (let x = 0; x < g.length; x++) for (let y = x + 1; y < g.length; y++) para(g[x], g[y]); for (const b of L.slice(i + 1)) if (g[0] && gk(b)[0]) para(g[0], gk(b)[0]); }); }
  ok(slabe === 0, `pary bramkarzy różniące się mniej niż 3 cechami: ${slabe} z ${par}`);
  // nie tylko w lidze: każdy bramkarz świata z każdym (do 29.12 raz na kilka losowych światów trafiała się para zbyt podobna)
  { const L = [...R.values()]; let z = 0; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) if (roznicaRekawic(L[i], L[j]) < 3) z++; ok(z === 0, `w całym świecie zbyt podobne pary: ${z} z ${(L.length * (L.length - 1)) / 2}`); }
  // stałość: druga rejestracja klubu i kolejny odczyt nie zmieniają pary; nawyk hali i plaży
  for (const { z, k } of br.slice(0, 200)) { rejestrujKlubSprzetu(s as never, k.id); ok(rekawiceZRejestru({ id: z.id, dna: z.dna }, { sezon: s.sezon }).odcisk === R.get(z.id)!.odcisk, `${z.nazwisko}: para zmieniła się między meczami`); }
  const PR = Array.from({ length: 6000 }, (_, i) => ({ id: `jr${i}`, dna: (i * 2654435761) >>> 0 })), udzial = (d: "futsal" | "plaza") => PR.filter((z) => graWRekawicachFP(z as never, d)).length / PR.length, f = udzial("futsal"), pl = udzial("plaza"); /* stała próba: losowy świat z 370 bramkarzami wahał się o ±7 pkt */ ok(f > 0.42 && f < 0.48 && pl > 0.77 && pl < 0.83, `rękawice w hali ${f.toFixed(2)}, na plaży ${pl.toFixed(2)}`);
  return `RĘKAWICE BRAMKARSKIE: ${br.length} bramkarzy, powtórek ${dubli}; ${par} zestawień meczowych, najmniejsza różnica ${min} cech; najdłuższy napis ${dlugi}`;
}
