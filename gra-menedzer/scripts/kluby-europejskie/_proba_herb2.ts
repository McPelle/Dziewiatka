import "../herby-brakujace/png";
import "../../src/data/sciezki";
import { readFileSync } from "fs";
import { HERB_OBCE_NAZWY } from "../../src/data/herbyObce";
import { HERBY_EURO_NAZWY } from "../../src/data/kluby-europejskie/herby";
import { zlozNazwe } from "../../src/ui/herbZNazwy";
const mapa: Record<string, string> = {}; for (const [n, k] of Object.entries({ ...HERB_OBCE_NAZWY, ...HERBY_EURO_NAZWY })) mapa[zlozNazwe(n)] ??= k;
const ODP = new Set(["fc", "f c", "cf", "c f", "sc", "s c", "afc", "a f c", "fk", "f k", "sk", "s k", "ac", "a c", "calcio", "fotboll", "fotball", "football club", "futebol clube", "if", "bk", "kf", "nk", "ss", "us", "as", "cd", "ud", "sd", "club", "pfc", "ofk", "fsv", "sv", "vfl", "vfb", "tsv", "rfc", "kfc", "ec", "esporte clube"]);
const txt = readFileSync(process.argv[2], "utf8");
const widz = new Set<string>();
for (const l of txt.split("\n").filter((l) => /^  — /.test(l))) for (const x of l.replace(/^[^:]+: generowany \(\d+\): /, "").split(" · ")) {
  const n = x.replace(/ \[[A-Z]{3}\]$/, ""); if (widz.has(n)) continue; widz.add(n);
  let k = zlozNazwe(n).replace(/\b(18|19|20)\d\d\b/g, "").replace(/\s+/g, " ").trim(); let zm = true;
  while (zm) { zm = false; for (const o of ODP) { if (k.startsWith(o + " ")) { k = k.slice(o.length + 1); zm = true; } if (k.endsWith(" " + o)) { k = k.slice(0, -o.length - 1); zm = true; } } }
  if (k !== zlozNazwe(n) && mapa[k]) console.error(`${x}  ⇒  „${k}” → ${mapa[k]}`);
}
