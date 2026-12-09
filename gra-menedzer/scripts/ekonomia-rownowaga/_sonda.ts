// Sonda: największe dzienne wpływy klubu gracza z treścią komunikatów (diagnostyka równowagi).
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
async function main() {
  const [poz = "B", zi = "7", sc = "krakow-i"] = process.argv.slice(2);
  const { nowaGra } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { rozpocznijKariere } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  ustawZiarno(Number(zi));
  const s = nowaGra("Sonda", SCIEZKI.find((x) => x.id === sc)!);
  const poziom = poz === "B" ? s.ligi.findIndex((l) => /klasa b/i.test(l.nazwa ?? "")) + 1 : Number(poz);
  const kand = Object.values(s.kluby).filter((k) => k.poziom === poziom && !k.rezerwaDla && !k.pozaLiga);
  const klub = poziom === 1 ? kand.find((k) => k.nazwa === "Górnik Zabrze")! : kand[Number(zi) % kand.length];
  rozpocznijKariere(s, klub.id);
  const dni: { d: number; t: string[] }[] = [];
  for (let i = 0; i < 560 && !s.koniecSezonu && !s.zwolniony; i++) {
    const k0 = s.kluby[s.mojKlub].kasa; const p = s.wiadomosci[0];
    dalejDzien(s);
    const nowe: string[] = []; for (const w of s.wiadomosci) { if (w === p) break; nowe.push(w.tekst); }
    dni.push({ d: s.kluby[s.mojKlub].kasa - k0, t: nowe.filter((x) => /zł/.test(x)) });
  }
  for (const x of dni.sort((a, b) => (process.env.UJEMNE ? a.d - b.d : b.d - a.d)).slice(0, 14)) console.log(`+${Math.round(x.d)} :: ${x.t.join(" | ").slice(0, 400)}`);
}
main();
