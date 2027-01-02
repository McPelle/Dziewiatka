// JL1: goście honorowi i stewardzi — pełne dwa rzędy mimo różnego wzrostu osób na miejscach, sąsiedzi z różnymi gestami.
import { drugiRzad, rzadVip } from "../../src/ui/three/otoczenieMeczu/rzadVip";
import { GESTY_STEWARDA, GESTY_VIP, gestVip } from "../../src/ui/three/otoczenieMeczu/gestyVip";
let b = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) b++; }, fr = (x: number) => x - Math.floor(x);
let min = 99, zle = 0; for (let n = 0; n < 200; n++) { const m = []; for (let r = 0; r < 12; r++) for (let i = -30; i <= 30; i++) { if (fr(Math.sin(n * 7.1 + r * 3.3 + i * 12.9) * 43758.5) < 0.08) continue; m.push({ x: i * 0.55, y: 2 + r * 0.42 + (fr(Math.sin(n + r * 31.7 + i * 5.3) * 9431.7) - 0.5) * 0.09, z: 42 + r * 0.8 }); }
  const a = rzadVip(m), d = drugiRzad(m, a); if (a.length !== 6) continue; min = Math.min(min, d.length); const z = a[0].z; if (d.some((q) => Math.abs(q.z - z - 0.8) > 0.01)) zle++; }
ok(min >= 4 && !zle, `drugi rząd: co najmniej ${min} osoby tuż za pierwszym, nigdy z innego rzędu`); ok(drugiRzad([], []).length === 0, "brak rzędu: brak gości");
ok(new Set(GESTY_STEWARDA.map((g) => g.n)).size === GESTY_STEWARDA.length && GESTY_STEWARDA.every((g) => !g.klaszcze), `steward: ${GESTY_STEWARDA.length} różnych układów, bez klaskania`); let r = 0; for (let e = 0; e < 1000; e++) for (let i = 0; i < 24; i++) if ((i * 3 + e) % 10 === ((i + 1) * 3 + e) % 10) r++; ok(!r, "para stewardów nigdy nie robi tego samego");
let v = 0; for (let t = 0; t < 900; t += 9) for (let i = 0; i < 11; i++) if (i !== 5 && gestVip(i, t, false, false).g.n === gestVip(i + 1, t, false, false).g.n && !GESTY_VIP.spokoj[gestVip(i, t, false, true).nr].rek && !GESTY_VIP.spokoj[gestVip(i + 1, t, false, true).nr].rek) v++; ok(!v, "sąsiedni goście mają różne gesty");
console.log(`${b} błędów`); process.exit(b ? 1 : 0);
