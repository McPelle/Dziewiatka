// Harness studia grafiki paczki „Stadion i baza” — prawdziwe komponenty gry, parametry w #hash:
//   tryb=stadion|osrodek · klub (nazwa) · poziom (1–9) · obiekty=parking:3,sklep:2,... (poziomy obiektów 0–5)
//   baza (0–5) · akademia · zima=1 · siatka=wzor,kolor,napiecie (wybór gracza: siatki w bazie i na stadionie)
import React from "react";
import { createRoot } from "react-dom/client";
import { nowaGra } from "../../src/engine/swiat";
import { Stadion3DWidok } from "../../src/ui/three/Stadion3DWidok";
import { Osrodek3D } from "../../src/ui/three/osrodek/Osrodek3D";
import { dataGry } from "../../src/engine/extranet";
import { wczytajDaneGry } from "../../src/ui/zapis";
// dane leniwe jak w grze (bez nich „karieryStare nie są wczytane”)
void wczytajDaneGry().then(() => {
const q = new URLSearchParams(location.hash.slice(1));
const s: any = nowaGra("Studio");
const poziom = +(q.get("poziom") ?? 1);
const nazwa = q.get("klub");
let klub: any = nazwa ? Object.values(s.kluby).find((k: any) => k.nazwa === nazwa) : null;
if (!klub) { const lista = Object.values(s.kluby).filter((k: any) => k.poziom === Math.min(poziom, s.ligi.length)); klub = lista[+(q.get("nr") ?? 0) % Math.max(1, lista.length)] ?? Object.values(s.kluby)[0]; }
s.mojKlub = klub.id;
for (const para of (q.get("obiekty") ?? "").split(",").filter(Boolean)) { const [k, v] = para.split(":"); klub.obiekty[k] = +v; }
if (q.get("baza")) klub.obiekty.baza = +q.get("baza")!;
if (q.get("akademia")) klub.akademia = +q.get("akademia")!;
if (q.get("poj")) klub.pojemnosc = +q.get("poj")!;
if (q.get("siatka")) { const [wzor, kolor, napiecie] = q.get("siatka")!.split(","); s.osrodek = { wersja: 1, siatka: { wzor, kolor, napiecie } }; }
if (q.get("zima") === "1") { const n = s.ligi[klub.poziom - 1]?.terminarz.length ?? 30; for (let k = 0; k < n; k++) { s.kolejka = k; const m = dataGry(s).getMonth() + 1; if (m === 12 || m <= 2) break; } }
(window as any).__dzKlub = { nazwa: klub.nazwa, poziom: klub.poziom, poj: klub.pojemnosc, obiekty: klub.obiekty };
function Scena() {
  const tryb = q.get("tryb") ?? "stadion";
  if (tryb === "osrodek") return <Osrodek3D s={s} klub={klub} wysokosc={560} />;
  return <Stadion3DWidok s={s} swiat={s} klub={klub} />;
}
createRoot(document.getElementById("root")!).render(<div style={{ width: "100%", padding: 10, boxSizing: "border-box", background: "#0b1622", color: "#dde" }}><Scena /></div>);
});
