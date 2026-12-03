// Zaślepka rejestru zasobów RN dla szybkiego podglądu (esbuild podaje obrazki jako adresy URL, nie ID zasobów).
export function getAssetByID(_: number) { return undefined; }
export function registerAsset(_: unknown) { return 0; }
