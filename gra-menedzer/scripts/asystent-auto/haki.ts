// Haki asystenta AUTO poza ligą (generatorTaktyki/haki.ts) — krótki test (pas lekki):
//   npx tsx scripts/asystent-auto/haki.ts [--ziarno 7]
//  1) mecz na żywo z AUTO: zaplanowane zmiany wchodzą w zaplanowanych minutach, przez zmianaGracza (limit, okienka);
//  2) puchar: asystentMeczu z rodzajem „puchar” — pełny plan, przepisy pucharu (bledySkladu), pauzujący poza składem;
//  3) reprezentacja (gracz-selekcjoner z AUTO): XI z jednym bramkarzem, ławka ≤ 12, bez kontuzjowanych, odprawa.
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { bledySkladu, planAsystenta, asystentMeczu } from "../../src/engine/generatorTaktyki";
import { hakiAsystenta } from "../../src/engine/generatorTaktyki/haki";
import { rozpocznijMeczNaZywo, krokMinuty, paraMojegoMeczu } from "../../src/engine/meczNaZywo";
import type { StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2); const i = argv.indexOf("--ziarno"); const Z = i < 0 ? 7 : Number(argv[i + 1]);
const bledy: string[] = []; const ok = (w: boolean, t: string) => { if (!w) bledy.push(t); else console.log(`  ✓ ${t}`); };
console.warn = () => {};
ustawZiarno(Z);
const s: StanGry = nowaGra("Test haków", SCIEZKI[SCIEZKI.length - 1]);
const lg = s.ligi[0]; rozpocznijKariere(s, [...lg.kluby].sort()[3]);
s.taktyka.auto = true; s.taktyka.asystent = { zakres: "wszystko", tryb: "auto" };
for (let d = 0; d < 400 && !s.taktyka.asystent?.planZmian?.length; d++) dalejDzien(s);
ok(!!hakiAsystenta.mecz && !!hakiAsystenta.kadra && !!hakiAsystenta.zmianyLive, "haki zarejestrowane przy ładowaniu generatora taktyki");

// 1) mecz na żywo
const plan = s.taktyka.asystent?.planZmian ?? [];
const para = paraMojegoMeczu(s);
ok(plan.length > 0 && !!para, `plan zmian AUTO przed meczem (${plan.length})`);
if (para) {
  const m = rozpocznijMeczNaZywo(s, para[0], para[1]);
  let n = 0; while (!m.koniec && n++ < 400) krokMinuty(s, m);
  const moj = m.zmianyLog.filter((x) => x.klubId === s.mojKlub);
  const zPlanu = plan.filter((p) => moj.some((x) => x.schodzi === p.schodzi && x.wchodzi === p.wchodzi));
  ok(zPlanu.length >= 1, `zmiany z planu wykonane na żywo: ${zPlanu.length}/${plan.length} (${zPlanu.map((p) => `${p.minuta}'`).join(", ")})`);
  ok(zPlanu.every((p) => { const x = moj.find((y) => y.schodzi === p.schodzi)!; return x.min >= Math.min(p.minuta, 90) && x.min <= p.minuta + 15; }), "zmiany w zaplanowanych minutach (± przerwa w grze)");
  ok(moj.length <= m.zasady.limit + 1, `limit zmian zachowany (${moj.length}/${m.zasady.limit})`);
  ok(m.komentarz.some((k) => k.tekst.startsWith("📋 Zmiana z planu asystenta")), "komentarz: zmiana z planu asystenta");
}

// 2) puchar — rywal z niższej ligi
const ryw = s.ligi[2]?.kluby[0] ?? s.ligi[1].kluby[0];
const odp = asystentMeczu(s, { rywalId: ryw, uSiebie: false, rodzaj: "puchar" });
ok(!!odp && odp.length > 0, `puchar: odprawa asystenta (${odp?.length ?? 0} zdań)`);
ok(bledySkladu(s, s.mojKlub, s.taktyka.sklad, s.taktyka.lawka ?? [], "puchar").length === 0, "puchar: zastosowany skład zgodny z przepisami");
const pp = planAsystenta(s, { rywalId: ryw, uSiebie: false, puchar: true, rodzaj: "puchar" });
ok(pp.rodzaj === "puchar" && pp.przepisy.some((x) => /dogrywk|Puchar/i.test(x)), "puchar: przepisy pucharu w planie");

// 3) reprezentacja — kadra z zawodników ligi (osoby jak w generatorReprezentacji/mecz.ts)
const pl = Object.values(s.zawodnicy).filter((z) => (z.kraj ?? "Polska") === "Polska" && z.klubId && !z.kontuzja).sort((a, b) => b.umiej - a.umiej);
const pula = [...pl.filter((z) => z.poz === "BR").slice(0, 3), ...pl.filter((z) => z.poz !== "BR").slice(0, 23)]; // powołania: 3 bramkarzy + 23 z pola
const kad = hakiAsystenta.kadra!(s, pula.map((z) => ({ id: z.id, poz: z.poz as "BR" | "OBR" | "POM" | "NAP", umiej: z.umiej, forma: z.forma, kondycja: z.kondycja, nazwisko: z.nazwisko })), false);
ok(!!kad && kad.xi.length === 11, `reprezentacja: XI (${kad?.formacja})`);
ok(!!kad && kad.xi.filter((id) => s.zawodnicy[id].poz === "BR").length === 1, "reprezentacja: dokładnie jeden bramkarz w XI");
ok(!!kad && kad.lawka.length <= 12 && kad.lawka.some((id) => s.zawodnicy[id].poz === "BR"), `reprezentacja: ławka ${kad?.lawka.length} ≤ 12 z rezerwowym bramkarzem`);
ok(!!kad && new Set([...kad.xi, ...kad.lawka]).size === kad.xi.length + kad.lawka.length, "reprezentacja: bez powtórzeń");
ok(!!kad && kad.zdania.length >= 3 && !/undefined|NaN/.test(kad.zdania.join(" ")), `reprezentacja: odprawa — ${kad?.zdania.join(" ")}`);

if (bledy.length) { console.log(`\n✗ ${bledy.length} błędów:\n${bledy.join("\n")}`); process.exit(1); }
console.log("\n✓ haki asystenta AUTO: 0 błędów");
