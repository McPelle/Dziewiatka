// Sesja 7 (2.1.23, zgłoszenie S3): spiker klubu 11×11 przy narodzinach profilu dostaje imię jedyne w CAŁYM świecie (nie tylko
// wśród spikerów i osób prawdziwych). Test sam zagęszcza świat: wszystkie imiona wąskiej puli zastępców zajęte w indeksie.
// Stare kariery: profil już zapisany — imię bez zmian po zapisie i wczytaniu.
//   npx tsx scripts/latka19/test-spiker-swiat.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { spikerKlubu } from "../../src/engine/spiker/osoba";
import { osobaSwiata, zapewnijLudziKlubu } from "../../src/engine/ludzieSwiata";
import { osobaZKlucza } from "../../src/engine/generatorRozmow/osobowosc";
import { zajmijWSwiecie, indeksImion } from "../../src/engine/osobyGenerowane/indeks";
import { przygotujZTekstu } from "../../src/ui/zapis";
import type { StanGry } from "../../src/engine/types";

let bl = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bl++; };
const log = console.log; const cisza = <T>(f: () => T): T => { console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = log; } };
ustawZiarno(4242);
const s = cisza(() => nowaGra("Trener Testowy", SCIEZKI.find((x) => x.id === "krakow-i")!) as StanGry);
const kluby = Object.values(s.kluby).filter((k) => k.poziom && k.poziom <= 9).slice(0, 40).map((k) => k.id);
// zagęszczenie, które wymusza zastępstwo: (1) rejestr ludzi klubów obsadzony, (2) „inny spiker” (wpis profilu) nosi już imię
// bazowe każdego spikera, (3) całą wąską pulę zastępców (199 kluczy, obie płcie) ma już ktoś inny w indeksie świata
const wzor = cisza(() => spikerKlubu(s, Object.values(s.kluby).find((k) => !kluby.includes(k.id))!.id)); // profil wzorcowy (cechy do wpisów)
const P = (s as StanGry & { spikerzy: { profile: Record<string, unknown> } }).spikerzy.profile;
const bazowe = cisza(() => kluby.map((id) => { zapewnijLudziKlubu(s, id); const os = osobaSwiata(s, id, "spiker"); return os ? { imie: os.imie, nazwisko: os.nazwisko } : osobaZKlucza(`spiker:${id}`, 0.15); }));
bazowe.forEach((b, i) => { P[`obcy-spiker:${i}`] = { cechy: wzor.cechy, n: 0, imie: b.imie, nazwisko: b.nazwisko }; });
let zag = 0; const ind0 = indeksImion(s);
for (const id of kluby) for (let n = 1; n < 200; n++) for (const sz of [0, 1]) { const o = osobaZKlucza(`spiker:${id}:zastepca:${n}`, sz); if (!ind0.has(`${o.imie} ${o.nazwisko}`)) { zajmijWSwiecie(s, o.imie, o.nazwisko, `obcy:${zag++}`); } }
const ind = indeksImion(s);
const sp = cisza(() => kluby.map((id) => spikerKlubu(s, id)));
const kolizje = sp.filter((x) => { const kto = ind.get(`${x.imie} ${x.nazwisko}`); return kto !== undefined && kto.startsWith("obcy:"); });
const imiona = new Set(sp.map((x) => `${x.imie} ${x.nazwisko}`)), bazoweZ = sp.filter((x, i) => `${x.imie} ${x.nazwisko}` === `${bazowe[i].imie} ${bazowe[i].nazwisko}`).length;
ok(kolizje.length === 0, `gęsty świat (${zag} imion wąskiej puli zastępców zajętych, imiona bazowe ma inny spiker): ${sp.length} spikerów — imion zajętych przez kogoś innego: ${kolizje.length}${kolizje.length ? " (" + kolizje.slice(0, 3).map((x) => `${x.imie} ${x.nazwisko}`).join(", ") + ")" : ""}`);
ok(imiona.size === sp.length && bazoweZ === 0, `spikerzy między sobą różni (${imiona.size}/${sp.length}), żaden z imieniem „innego spikera” (${bazoweZ})`);
// stara kariera: profile zapisane → po wczytaniu te same imiona (bez narodzin od nowa)
const przed = sp.map((x) => `${x.klubId}:${x.imie} ${x.nazwisko}`);
const z = cisza(() => { const r = przygotujZTekstu(JSON.stringify(s)) as unknown as { s?: StanGry }; return (r.s ?? r) as StanGry; });
const po = cisza(() => kluby.map((id) => { const x = spikerKlubu(z, id); return `${x.klubId}:${x.imie} ${x.nazwisko}`; }));
ok(po.every((x, i) => x === przed[i]), `zapis → wczytanie: imiona spikerów bez zmian (${po.filter((x, i) => x !== przed[i]).length} zmienionych)`);
console.log(bl ? `BŁĘDY: ${bl}` : "OK — spiker z imieniem jedynym w świecie"); if (bl) process.exitCode = 1;
