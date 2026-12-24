// Zespół sędziowski w meczu na żywo: kto co robi wg obsady (generatorSedziow — obsada meczu, ta sama co w wyniku).
// • asystenci związkowi podnoszą chorągiewkę przy spalonym; klubowi (A/B/C, art. 6 pkt 10 Postanowień PZPN) sygnalizują
//   wyłącznie wyjście piłki — spalone ocenia sam sędzia główny, więc rywale protestują;
// • sędzia techniczny (E, I, II liga, PP od 1/32) podnosi elektroniczną tablicę przy zmianach; niżej zmianę sygnalizuje
//   sędzia, a kierownik pokazuje numery na ręcznej tabliczce;
// • VAR — tylko gdzie jest (wpisy VAR robi już silnik); tu krótkie „check complete” w ciszy, bez ingerencji.
// Realnym sędziom NIE przypisujemy błędów ani kontrowersji — tylko neutralne czynności (chorągiewka, tablica).
import { sedziaNaZywo } from "../generatorSedziow/obsada";
import { Los } from "../generatorSwiata/los";
import { dopKlubu, inicjalINazwisko } from "../odmiana";
import type { Komentarz, MeczLive } from "../meczNaZywo";
import type { StanGry } from "../types";
import type { OprawaSzczebla, StanRealizmu } from "./typy";

const nzw = (o?: { imie: string; nazwisko: string }) => (o ? inicjalINazwisko(o) : "");

export function wpisySedziow(s: StanGry, m: MeczLive, R: StanRealizmu, op: OprawaSzczebla | undefined, minTxt: string): Komentarz[] {
  const out: Komentarz[] = [];
  if (m.karne || m.koniec) { R.wid.spalone = [...m.staty.spalone] as [number, number]; R.wid.zmiany = m.zmianyLog.length; return out; }
  const L = new Los("sedziowie", m.dom.klubId, m.gosc.klubId, s.sezon, s.kolejka, m.polowa, m.min);
  let ob; try { ob = sedziaNaZywo(s, m).obsada; } catch { ob = undefined; }
  const klubowi = op ? op.asystenci === "klubowi" : !!ob?.spoleczni;
  // nowe spalone
  for (const j of [0, 1] as const) {
    const nowe = m.staty.spalone[j] - R.wid.spalone[j];
    if (nowe > 0 && R.ileSedziow < 7 && L.szansa(klubowi ? 0.55 : 0.3)) {
      const atak = s.kluby[(j ? m.gosc : m.dom).klubId], obr = s.kluby[(j ? m.dom : m.gosc).klubId];
      if (klubowi) {
        out.push({ min: minTxt, typ: "info", tekst: L.z([
          `🚩 Sędzia sam odgwizduje spalonego ${dopKlubu(atak.nazwa)} — klubowy asystent przy linii tylko rozkłada ręce, on sygnalizuje wyłącznie auty.`,
          `🚩 Gwizdek: spalony. Zawodnicy ${dopKlubu(atak.nazwa)} krzyczą, że sędzia ze środka boiska tego nie widział — „a gdzie ma stać, jak jest sam?” — odpowiada ktoś z ławki.`,
          `🚩 Kierownik ${dopKlubu(obr.nazwa)} z chorągiewką przy linii nawet nie drgnął — spalonego odgwizdał sam sędzia.`,
        ]) });
      } else {
        const a = ob?.asystenci[j % Math.max(1, ob.asystenci.length)];
        out.push({ min: minTxt, typ: "info", tekst: L.z([
          `🚩 Chorągiewka w górze — asystent${a ? ` ${nzw(a)}` : ""} sygnalizuje spalonego ${dopKlubu(atak.nazwa)}.`,
          `🚩 Asystent${a ? ` ${nzw(a)}` : ""} trzymał chorągiewkę do końca akcji i dopiero wtedy ją podniósł — spalony.`,
        ]) });
      }
      R.ileSedziow++;
    }
  }
  R.wid.spalone = [...m.staty.spalone] as [number, number];
  // nowe zmiany: tablica sędziego technicznego / ręczna tabliczka
  for (let i = R.wid.zmiany; i < m.zmianyLog.length; i++) {
    const z = m.zmianyLog[i]; if (!L.szansa(0.35) || R.ileSedziow >= 9) continue;
    const we = s.zawodnicy[z.wchodzi], sch = s.zawodnicy[z.schodzi]; if (!we || !sch) continue;
    // 2.1.20 (sesja 3, audyt komentarza): kilka wariantów każdej tablicy, kolejno wg numeru zmiany w meczu — bez powtórzeń tej samej frazy (bez losowania)
    const tech = ob?.techniczny ? ` ${nzw(ob.techniczny)}` : "", kier = dopKlubu(s.kluby[z.klubId].nazwa), W = (t: string[]) => t[i % t.length];
    const t = op?.tablicaZmian === "elektroniczna" ? W([`🔢 Sędzia techniczny${tech} podnosi tablicę: zielone ${we.numer}, czerwone ${sch.numer}.`, `🔢 Tablica w górze${tech ? ` — trzyma ją${tech}` : ""}: wchodzi ${we.numer}, schodzi ${sch.numer}.`, `🔢 Na elektronicznej tablicy zielone ${we.numer} i czerwone ${sch.numer} — zmiana.`, `🔢 Sędzia techniczny${tech} pokazuje zmianę: ${sch.numer} kończy, ${we.numer} wchodzi na boisko.`])
      : op?.tablicaZmian === "reczna" ? W([`🔢 Kierownik ${kier} unosi ręczną tabliczkę z numerami ${we.numer} i ${sch.numer} — sędzia przepuszcza zmianę przy linii środkowej.`, `🔢 Ręczna tabliczka w górze: ${we.numer} za ${sch.numer}, zmiana przy linii środkowej.`, `🔢 Kierownik drużyny pokazuje tabliczkę — ${sch.numer} schodzi, ${we.numer} wchodzi.`])
      : m.zasady.powrotne ? W([`🔢 Zmiana powrotna zgłoszona sędziemu przy linii — ${we.numer} wchodzi, ${sch.numer} schodzi (może jeszcze wrócić).`, `🔢 Kolejna zmiana powrotna: ${sch.numer} schodzi na ławkę, ${we.numer} wraca do gry.`, `🔢 Przy linii zmiana powrotna — ${we.numer} za ${sch.numer}, ten drugi może jeszcze wejść.`])
      : W([`🔢 Sędzia daje znak ręką — zmiana przy linii środkowej: ${we.numer} za ${sch.numer}.`, `🔢 Zmiana przy linii środkowej: ${sch.numer} schodzi, ${we.numer} wchodzi.`, `🔢 Sędzia przepuszcza zmianę — na boisko wbiega ${we.numer}, zjeżdża ${sch.numer}.`, `🔢 ${we.numer} zastępuje ${sch.numer}, sędzia potwierdza zmianę gestem.`]);
    out.push({ min: minTxt, typ: "info", tekst: t }); R.ileSedziow++;
  }
  R.wid.zmiany = m.zmianyLog.length;
  // VAR: cichy check po golu (gdzie jest VAR) — gol uznany po sprawdzeniu
  if (op?.var && R.wid.kartki !== -1) {
    for (let i = 0; i < m.gole.length; i++) {
      const k = `var:check:${i}`; if (R.uzyte.includes(k)) continue; R.uzyte.push(k);
      if (L.szansa(0.3) && m.gole[i].typ !== "karny") out.push({ min: minTxt, typ: "var", tekst: ["📺 Krótka pauza przed wznowieniem — sędzia z palcem przy słuchawce, VAR sprawdza akcję bramkową. „Check complete” — gol uznany.", "📺 VAR sprawdza akcję bramkową — sędzia czeka z ręką przy słuchawce. Sprawdzenie zakończone, gol uznany.", "📺 Chwila ciszy na stadionie: wóz VAR przegląda akcję. „Check complete” — bramka zostaje.", "📺 Sędzia wstrzymuje wznowienie, VAR ogląda powtórki. Bez zastrzeżeń — gol uznany."][i % 4] }); // 2.1.20: warianty kolejno wg numeru gola (bez powtórzeń frazy)
    }
  }
  return out;
}
