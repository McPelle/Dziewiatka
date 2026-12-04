import { uriOdznakiTekstowej } from "../../src/ui/odznakaRekawa";
for (const t of ["EL. ME","EL. MŚ","LIGA NARODÓW","TURNIEJ","RESPECT"]) { const u = uriOdznakiTekstowej(t, "#0b1d4f", "#ffffff").uri; console.log(t, u.length, u.slice(-24)); }
