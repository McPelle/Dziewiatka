// Zaślepka require("*.png") dla testera (Metro w grze podaje zasób; tu — ścieżka pliku). Importować zaraz po srodowisko.
import Module from "node:module";
(Module as unknown as { _extensions: Record<string, (m: { exports: unknown }, f: string) => void> })._extensions[".png"] = (m, f) => { m.exports = { uri: f }; };
