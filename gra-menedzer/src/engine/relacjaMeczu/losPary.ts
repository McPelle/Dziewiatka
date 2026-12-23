// 2.1.23 („jeden organizm”, P51): implementacja losPary (hakInneBoiska) — strumień mulberry32 z ziarna meczu pary (P43).
import type { StanGry } from "../types";
import { hash32, ziarnoLosuMeczu, zLosem } from "../statystykiMeczu/los";
import { ustawLosPary } from "./hakInneBoiska";

ustawLosPary(<T,>(s: StanGry, dom: string, gosc: string, rodzaj: string, f: () => T): T => zLosem({ v: hash32(`${rodzaj}|${ziarnoLosuMeczu(s, dom, gosc)}`) }, f));
