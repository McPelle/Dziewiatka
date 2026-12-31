// Haki shaderów trafiają też do materiału lekkiego (MeshLambertMaterial, słaby telefon). Zmienne, które istnieją tylko
// w materiale pełnym (MeshStandard/Physical), psują tam kompilację: część stroju znika albo robi się czarna.
//   node scripts/straznik/shaderyLekkie.cjs <katalog gra-menedzer>
const fs = require("fs"), path = require("path");
const K = process.argv[2] || process.cwd(), ZLE = /\b(totalDiffuse|totalSpecular)\b/;
const pliki = []; (function idz(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) idz(f); else if (/\.tsx?$/.test(e.name)) pliki.push(f); } })(path.join(K, "src"));
let n = 0; for (const f of pliki) fs.readFileSync(f, "utf8").split("\n").forEach((l, i) => { if (ZLE.test(l)) { n++; console.log(`✗ ${path.relative(K, f)}:${i + 1} ${l.trim().slice(0, 140)}`); } });
console.log(n ? `✗ ${n} miejsc z shaderem, który nie działa na słabym telefonie` : "✓ shadery bez zmiennych materiału pełnego"); process.exit(n ? 1 : 0);
