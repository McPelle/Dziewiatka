// Model wyniku w relacji meczu na żywo: komentarz mówi to, co widać na boisku — motywacja z tabeli (awans, utrzymanie,
// „wakacje”), autobus słabszego, dzień konia / słabszy dzień drużyny (dopiero gdy to widać w wyniku i grze).
import type { MeczLive } from "../meczNaZywo";
import type { StanGry } from "../types";
import { dopKlubu } from "../odmiana";

const wez = (t: string[], k: number) => t[Math.abs(k) % t.length];

/** Jedna linia komentarza (albo null) dla bieżącej minuty — wołane z krokMinuty po tempoGoli. Deterministyczne. */
export function komentarzModelu(s: StanGry, m: MeczLive): string | null {
  const k = m.modelWyniku; if (!k || m.tlo) return null;
  const nazwa = (sd: "dom" | "gosc") => s.kluby[(sd === "dom" ? m.dom : m.gosc).klubId]?.nazwa ?? "";
  const pow = k.pow ?? 0, h = m.dom.klubId.length * 7 + m.gosc.klubId.length * 3 + m.min;
  if (m.polowa === 1 && m.min === 3 && !(pow & 1) && k.mot) {
    k.pow = pow | 1;
    const sd: "dom" | "gosc" | null = k.mot[0] ? "dom" : k.mot[1] ? "gosc" : null; if (!sd) return null;
    const o = k.mot[sd === "dom" ? 0 : 1]!, n = nazwa(sd);
    if (o.startsWith("walka o awans")) return wez([`📈 Dla ${dopKlubu(n)} to mecz o awans — każdy punkt jest na wagę złota, widać to od pierwszego gwizdka.`, `📈 ${n} walczy o awans i gra z nożem na gardle — pełne zaangażowanie od początku.`], h);
    if (o.startsWith("walka o utrzymanie")) return wez([`📉 ${n} broni się przed spadkiem — w takich meczach nogi same niosą.`, `📉 Mecz o utrzymanie dla ${dopKlubu(n)}: twarde wejścia, zero odpuszczania.`], h);
    if (o.startsWith("mecz z liderem")) return wez([`🔥 Mecz z liderem tabeli — ${n} wygląda na mocno zmobilizowany.`, `🔥 ${n} podejmuje lidera i od początku gra z ogromną determinacją.`], h);
    return wez([`🏖 ${n} nie gra już o nic — w środku tabeli, bez szans na awans i bez strachu o spadek. Tempo raczej spacerowe.`, `🏖 Dla ${dopKlubu(n)} sezon w zasadzie się skończył — trochę „wakacyjnie” w ich grze.`], h);
  }
  if (m.polowa === 1 && m.min === 12 && !(pow & 2) && k.autobus) {
    k.pow = pow | 2; const n = nazwa(k.autobus);
    return wez([`🚌 ${n} parkuje autobus — cała drużyna za linią piłki, dwie czwórki tuż przed polem karnym.`, `🚌 ${n} gra bardzo nisko, czeka na błąd rywala i kontrę — klasyczny autobus.`], h);
  }
  if (m.polowa === 2 && m.min >= 55 && m.min <= 70 && !(pow & 4) && k.dzien) {
    const roz = m.gd - m.gg;
    const sd: "dom" | "gosc" | null = k.dzien[0] > 1.25 && roz >= 2 ? "dom" : k.dzien[1] > 1.25 && roz <= -2 ? "gosc" : k.dzien[0] < 0.78 && roz <= -1 ? "dom" : k.dzien[1] < 0.78 && roz >= 1 ? "gosc" : null;
    if (!sd) return null;
    k.pow = pow | 4; const n = nazwa(sd), dobry = k.dzien[sd === "dom" ? 0 : 1] > 1;
    return dobry ? wez([`🐎 ${n} ma dziś dzień konia — wychodzi im absolutnie wszystko.`, `🐎 Co strzał, to zagrożenie: ${n} w swoim najlepszym dniu.`], h)
      : wez([`😩 ${n} ma wyraźnie słabszy dzień — niecelne podania, spóźnione wejścia, brak pomysłu.`, `😩 Nic się dziś nie klei w grze ${dopKlubu(n)}.`], h);
  }
  return null;
}
