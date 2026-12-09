// OTOCZENIE MECZU 3D (Mecz3D): plan osób i zachowań wokół boiska wg szczebla, reżyser reakcji trybun, ławka, rekwizyty przy boisku.
// README: scripts/mecz3d-otoczenie/README.md. Tester: npx tsx scripts/mecz3d-otoczenie/tester.ts
export { planOtoczeniaMeczu, miejscePodajacego, celRozgrzewki, type PlanOtoczenia, type WejscieOtoczenia } from "./plan";
export { nowyRezyserTrybun, type RezyserTrybun, type ImpulsTrybun, type DzwiekTrybun, type MeczTrybun } from "./rezyserTrybun";
export { wierzchLawki } from "./lawka";
