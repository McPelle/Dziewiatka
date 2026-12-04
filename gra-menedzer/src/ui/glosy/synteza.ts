// Rdzeń syntezy (bez DOM): tekst → zdania → fonemy → model VITS (onnxruntime-web) → przekształcenie głosu (DSP).
// Używany przez Web Workera gry (worker.ts) i przez tester w Node (scripts/glosy/tester.ts) — identyczny wynik.
import { fonemyZdania, idsFonemow, zdaniaTekstu } from "./fonetyka";
import { przetworzGlos } from "./przetwarzanie";
import type { ModelGlosu, Wypowiedz } from "./generator";

/** Minimalny interfejs onnxruntime-web (bez zależności typów od pakietu). */
export interface OrtTensor { data: Float32Array | BigInt64Array; dims: readonly number[] }
export interface OrtSesja { run(we: Record<string, OrtTensor>): Promise<Record<string, OrtTensor>> }
export interface OrtModul { Tensor: new (typ: string, dane: Float32Array | BigInt64Array, wym: number[]) => OrtTensor }

export const SR_MODELU = 22050;

/** Surowe wyjście modelu dla jednego zdania. */
export async function modelZdanie(ort: OrtModul, sesja: OrtSesja, ids: number[], skale: [number, number, number]): Promise<Float32Array> {
  const we = {
    input: new ort.Tensor("int64", BigInt64Array.from(ids.map((x) => BigInt(x))), [1, ids.length]),
    input_lengths: new ort.Tensor("int64", BigInt64Array.from([BigInt(ids.length)]), [1]),
    scales: new ort.Tensor("float32", Float32Array.from(skale), [3]),
  };
  const r = await sesja.run(we);
  const o = (r.output ?? Object.values(r)[0]).data as Float32Array;
  return Float32Array.from(o);
}

/** Pauza po zdaniu zależnie od znaku końcowego [s]. */
export const pauzaPo = (z: string) => (/[?!]$/.test(z) ? 0.32 : /[.…]$/.test(z) ? 0.28 : /[,;:]$/.test(z) ? 0.1 : 0.15);

/** Długie zdania dzielone na frazy przy przecinkach (szybszy start mowy; model widzi przecinek → intonacja ciągła). */
export function frazy(tekst: string): string[] {
  const out: string[] = [];
  for (const z of zdaniaTekstu(tekst)) {
    if (z.length <= 70) { out.push(z); continue; }
    let reszta = z;
    while (reszta.length > 70) {
      const ok = [...reszta.matchAll(/[,;:] /g)].map((m) => m.index! + 1).filter((i) => i >= 22 && reszta.length - i >= 18);
      if (!ok.length) break;
      const i = ok.reduce((a, b) => (Math.abs(b - 45) < Math.abs(a - 45) ? b : a));
      out.push(reszta.slice(0, i).trim()); reszta = reszta.slice(i).trim();
    }
    out.push(reszta);
  }
  return out;
}

/** Wypowiedź podzielona na frazy; każda syntetyzowana i przetwarzana osobno (strumieniowo).
 *  `srWy` — częstotliwość wyjścia (AudioContext urządzenia; przepróbkowanie sinc w workerze).
 *  `sucha` — próbki bez ogona pogłosu: następna fraza startuje po sucha + pauza (ogony się nakładają). */
export async function* syntezuj(ort: OrtModul, sesje: Partial<Record<ModelGlosu, OrtSesja>>, tekst: string, w: Wypowiedz, srWy = SR_MODELU): AsyncGenerator<{ pcm: Float32Array; sucha: number; sr: number; zdanie: string; pauza: number }> {
  const sesja = sesje[w.model] ?? Object.values(sesje)[0];
  if (!sesja) throw new Error("brak modelu głosu");
  const zd = frazy(tekst);
  for (let i = 0; i < zd.length; i++) {
    const ipa = fonemyZdania(zd[i], w.wymowa);
    const ids = idsFonemow(ipa);
    if (ids.length < 5) continue;
    const surowe = await modelZdanie(ort, sesja, ids, w.skale);
    const { pcm, sucha } = przetworzGlos(surowe, SR_MODELU, { ...w.dsp, ziarno: (w.dsp.ziarno + i * 101) >>> 0, przeciaganie: i === zd.length - 1 ? w.dsp.przeciaganie : 0 }, srWy);
    yield { pcm, sucha, sr: srWy, zdanie: zd[i], pauza: i === zd.length - 1 ? 0 : pauzaPo(zd[i]) };
  }
}
