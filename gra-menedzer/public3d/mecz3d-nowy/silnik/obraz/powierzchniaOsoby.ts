// Powierzchnia stroju TEJ osoby dla ruchu składanego na żywo (silnik/ruch): profil koszulki i spodenek z receOdStroju.ts (liczony raz na osobę, z budową, mięśniami i krojem). Bez profilu — zmierzony model.
import type { Rig } from "../../../../src/ui/three/pilkarzModel";
import * as stroj from "../../../../src/ui/three/receOdStroju";
import { POW_MODELU, powierzchniaZProfilu, type Powierzchnia, type ProfilStroju } from "../ruch/powierzchnia";

const pamiec = new WeakMap<Rig, Powierzchnia>();
export function powierzchniaOsoby(r: Rig): Powierzchnia { let p = pamiec.get(r); if (p) return p; try { const q = (stroj as unknown as { profilStroju?: (r: Rig) => ProfilStroju | null }).profilStroju?.(r); p = q && q.bryly.length === 3 ? powierzchniaZProfilu(q) : POW_MODELU; } catch { p = POW_MODELU; } pamiec.set(r, p); return p; }
