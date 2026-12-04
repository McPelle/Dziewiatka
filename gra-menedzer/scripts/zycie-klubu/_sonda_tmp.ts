import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawZycieKlubu } from "../../src/engine/generatorZyciaKlubu";
console.warn = () => {};
ustawZycieKlubu(process.argv[2] === "1");
ustawZiarno(7);
const s = nowaGra("Tester", SCIEZKI[0]);
rozpocznijKariere(s, s.ligi[0].kluby[0]);
dalejDzien(s);
const S = s as any;
function zbierz(): Map<string, number | undefined> {
  const m = new Map<string, number | undefined>();
  const odw = (x: any, p: string, gl: number) => { if (!x || typeof x !== "object" || gl > 4) return; if (Array.isArray(x)) { x.forEach((e, i) => odw(e, `${p}[${i}]`, gl + 1)); return; } if (typeof x.imie === "string" && typeof x.nazwisko === "string") m.set(`${p}:${x.imie} ${x.nazwisko}`, x.dna); for (const [k, v] of Object.entries(x)) if (v && typeof v === "object") odw(v, `${p}.${k}`, gl + 1); };
  for (const [g, v] of Object.entries({ juniorzy: S.juniorzy, kadraSedziow: S.kadraSedziow, dysc: S.dyscyplina?.osoby, zycie: S.zycieKlubu?.osoby, l2: S.lista2Reszta?.akademia?.trenerzy, akO: S.akademiaKlubu?.osoby, akA: S.akademiaKlubu?.agenci, perO: S.personel?.osoby, perR: S.personel?.rynek, sk: S.poprawki?.siecSkautow, rs: S.poprawki?.rynekSkautow, sp: S.sponsoring?.osoby, mg: S.murawa?.greenkeeper, ml: S.murawa?.ludzie })) odw(v, g, 0);
  return m;
}
const a = zbierz();
const lic = new Map<number, string[]>(); for (const [k, d] of a) if (d != null) lic.set(d, [...(lic.get(d) ?? []), k]);
for (const [d, ks] of lic) if (ks.length > 1) console.log("DUP", d, ks.join(" | "));
for (const [k, d] of a) if (d == null) console.log("BRAK", k);
dalejDzien(s);
const b = zbierz();
for (const [k, d] of b) if (a.has(k) && a.get(k) !== d) console.log("ZMIANA", k, a.get(k), "→", d);
