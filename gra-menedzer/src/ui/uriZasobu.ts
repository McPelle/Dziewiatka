// Adres obrazka z require() / { uri } / { default } (web) — do tekstur 3D (herby, naszywki) i <img>.
import { Image } from "react-native";

export function uriZasobu(src: unknown): string | undefined {
  if (!src) return undefined;
  if (typeof src === "string") return src;
  if (typeof src === "number") { try { const r = (Image as unknown as { resolveAssetSource?: (n: number) => { uri?: string } | null }).resolveAssetSource?.(src); return r?.uri; } catch { return undefined; } }
  const o = src as { uri?: string; default?: unknown };
  return o.uri ?? (o.default != null ? uriZasobu(o.default) : undefined);
}
