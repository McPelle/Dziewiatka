// Harness studia grafiki dla ośrodka, siatek i reklam na stadionie — prawdziwe komponenty gry, parametry w #hash:
//   tryb=osrodek|baza|siatka|stadion · klub · poziom · baza (0–5) · akademia · budowa=1 · zima=1 (miesiąc gry: styczeń)
//   siatka: wzor,kolor,napiecie (np. heks,barwy,chmurka) · stadion: sponsorzy=1, puchar=pp|uefa (stadion „czysty”)
// `baza` = stara scena BazaTreningowa3D (do zrzutów „przed”).
import React from "react";
import { createRoot } from "react-dom/client";
import { nowaGra } from "../../src/engine/swiat";
import { Stadion3DWidok } from "../../src/ui/three/Stadion3DWidok";
import { BazaTreningowa3D } from "../../src/ui/three/BazaTreningowa3D";
import { Osrodek3D } from "../../src/ui/three/osrodek/Osrodek3D";
import { PodgladSiatki3D } from "../../src/ui/three/osrodek/PodgladSiatki3D";
import { siatkaKlubu } from "../../src/engine/osrodek/siatki";
import { ustawMeczReklam } from "../../src/ui/three/sponsorzyStadionu3d";
import { barwyKlubu } from "../../src/data/barwy";
import { dataGry } from "../../src/engine/extranet";
import { wczytajDaneGry } from "../../src/ui/zapis";
// 2.1.28: dane leniwe (karieryStare…) jak w grze — bez nich nowaGra kończyła się błędem i arkusz był pusty
void wczytajDaneGry().then(() => {
const q = new URLSearchParams(location.hash.slice(1));
const s: any = nowaGra("Studio");
const poziom = +(q.get("poziom") ?? 1);
const nazwa = q.get("klub");
let klub: any = nazwa ? Object.values(s.kluby).find((k: any) => k.nazwa === nazwa) : null;
if (!klub) klub = Object.values(s.kluby).find((k: any) => k.poziom === Math.min(poziom, s.ligi.length)) ?? Object.values(s.kluby)[0];
s.mojKlub = klub.id;
if (q.get("baza")) klub.obiekty.baza = +q.get("baza")!;
if (q.get("akademia")) klub.akademia = +q.get("akademia")!;
if (q.get("poj")) klub.pojemnosc = +q.get("poj")!;
if (q.get("budowa") === "1") s.budowy = [{ id: "h", cel: { rodzaj: "obiekt", typ: "baza" }, nazwa: "Rozbudowa bazy", firmaId: "murpol", koszt: 1, zaplacono: 0, dniRazem: 90, dniMinelo: 20, opoznienie: 0, ograniczenie: 0, frekKara: 0, zdarzenia: [] }];
if (q.get("zima") === "1") { const n = s.ligi[klub.poziom - 1]?.terminarz.length ?? 30; for (let k = 0; k < n; k++) { s.kolejka = k; const m = dataGry(s).getMonth() + 1; if (m === 12 || m <= 2) break; } }
(window as any).__dzData = String(dataGry(s));
if (q.get("sponsorzy") === "1") s.sponsorzy = [["Arena Kruszywa", "stadionowy"], ["Mleczarnia Gródek", "glowny"], ["Okna Sokół", "trybuna"], ["Ciepłownia Nadwarciańska", "telebim"], ["Piekarnia Kłos", "bandy"], ["Medivita Przychodnie", "medyczny"], ["Źródlanka Beskid", "napoje"], ["Auto-Hak Serwis", "motoryzacyjny"], ["Tartak Jodłowy", "bandy"]].map(([nazwa, typ]) => ({ nazwa, typ, wartosc: 100000, sezonDo: (s.sezon ?? 2026) + 2 }));
if (q.get("puchar") === "pp") ustawMeczReklam({ rodzaj: "pucharPolski", nazwa: "STS Puchar Polski — 1/4 finału", cwiercfinalPlus: true });
if (q.get("puchar") === "uefa") ustawMeczReklam({ rodzaj: "uefa", uefa: "LK", fazaUefa: "ligowa" });
(window as any).__dzKlub = { nazwa: klub.nazwa, poziom: klub.poziom };
function Scena() {
  const tryb = q.get("tryb") ?? "osrodek";
  if (tryb === "baza") return <BazaTreningowa3D s={s} klub={klub} wysokosc={560} />;
  if (tryb === "osrodek") return <Osrodek3D s={s} klub={klub} wysokosc={560} />;
  if (tryb === "siatka") { const [wzor, kolor, napiecie] = (q.get("siatka") ?? "kwadrat,biala,trapez").split(","); const sp = siatkaKlubu(klub, barwyKlubu(klub.nazwa), { wzor, kolor, napiecie } as any); return <PodgladSiatki3D spec={sp} wysokosc={300} />; }
  return <Stadion3DWidok s={s} swiat={s} klub={klub} />;
}
createRoot(document.getElementById("root")!).render(<div style={{ width: "100%", padding: 10, boxSizing: "border-box", background: "#0b1622", color: "#dde" }}><Scena /></div>);
});
