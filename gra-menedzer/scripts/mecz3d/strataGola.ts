// Reakcje po stracie gola w nowym meczu: 30 000 goli na 11, w hali i na plaży, sąsiad nigdy nie robi tego samego. Uruchamia próbę silnika.
import { spawnSync } from "node:child_process";
import path from "node:path";
const r = spawnSync(process.execPath, [path.join(__dirname, "../../public3d/mecz3d-nowy/narzedzia/test-straty.mjs")], { stdio: "inherit" });
process.exit(r.status ?? 1);
