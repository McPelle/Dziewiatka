// Widzowie z bliska: każda kobieta inaczej uczesana, sąsiednie warianty z inną miną; plisa, pasek i suwak z cieniem. Uruchom: npx tsx scripts/kibice3d/uczesania.test.ts
import { FRYZURY_KOBIET, UCZESANIE, USTA, USTA_RYSY, ustaOsoby } from "../../src/ui/three/kibiceZBliska";
import { GLSL_WARSTWY } from "../../src/ui/three/zasoby/ubiorKibicow";
const bledy: string[] = [], u = UCZESANIE.map((f, i) => f(i * 3 + 1));
if (UCZESANIE.length !== FRYZURY_KOBIET.length) bledy.push("uczesań i fryzur jest różna liczba");
if (new Set(u.map((x, i) => `${FRYZURY_KOBIET[i][0]}|${x.przedz ?? 0}|${!!x.grzywka}`)).size !== u.length) bledy.push("dwie kobiety uczesane tak samo");
if (u.filter((x) => (x.przedz ?? 0) > 0.015).length < 1 || u.filter((x) => (x.przedz ?? 0) < -0.015).length < 1 || !u.some((x) => x.grzywka) || !FRYZURY_KOBIET.some((f) => f.includes("kucyk")) || !FRYZURY_KOBIET.some((f) => f.includes("kok"))) bledy.push("brak przedziałka z boku, grzywki, kucyka albo koka");
const kob = [1, 4, 7, 10, 13, 16].map(ustaOsoby); if (new Set(kob).size !== 6) bledy.push(`kobiety: tylko ${new Set(kob).size} różnych min`);
if (new Set(Array.from({ length: 18 }, (_, i) => ustaOsoby(i))).size !== USTA.length) bledy.push("nie wszystkie miny używane");
for (const v of [-1, -0.4, 0, 0.5, 1]) if (Math.abs(USTA_RYSY.asym_twarz(v)) > 0.1 || USTA_RYSY.usta_wysun(v) > 0 || USTA_RYSY.usta_kaciki(v) < 0.24 || USTA_RYSY.usta_kaciki(v) > 0.44) bledy.push(`rysy ust ${v}: krzywe kąciki albo wysunięte wargi`);
if (USTA.some((x) => x.usm > 0.3 || x.zac > 0.2 || Math.abs(x.asym) > 0.03 || (x.inne?.e_smutek ?? 0) > 0.12)) bledy.push("mina w spoczynku mocniejsza niż u zawodników");
if (!/klamra/.test(GLSL_WARSTWY) || !/przeszycie/.test(GLSL_WARSTWY)) bledy.push("plisa albo pasek bez grubości");
for (const b of bledy) console.log("✗", b); console.log(bledy.length ? `BŁĘDY: ${bledy.length}` : "✓ uczesania, miny i dodatki"); process.exit(bledy.length ? 1 : 0);
