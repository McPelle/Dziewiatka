// Serwer testowy: te same adresy co na stronie gry (/3d/… = public3d). Eksport: serwer() → { url, zamknij }. Sam: node narzedzia/serwer.mjs [port]
import fs from "node:fs"; import path from "node:path"; import http from "node:http";
const P3D = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const TYPY = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg", ".glb": "model/gltf-binary", ".json": "application/json", ".ttf": "font/ttf", ".ktx2": "image/ktx2", ".wasm": "application/wasm", ".mp3": "audio/mpeg", ".ogg": "audio/ogg" };
export async function serwer(port = 0) {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(new URL(q.url, "http://x").pathname).replace("/mecz3d-nowy/gra/", `/mecz3d-nowy/${process.env.MECZ_GRA ?? "gra"}/`), basis = /^\/3d\/basis\/(basis_transcoder\.(?:js|wasm))$/.exec(u) /* transkoder KTX2 — na stronie gry kopiuje go build-strona.mjs */, f = basis ? path.join(P3D, "../node_modules/three/examples/jsm/libs/basis", basis[1]) : path.join(P3D, u.replace(/^\/3d\//, "/")); if (!u.startsWith("/3d/") || (!basis && !f.startsWith(P3D)) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); } r.writeHead(200, { "content-type": TYPY[path.extname(f)] ?? "application/octet-stream" }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(port, "127.0.0.1", ok)); return { url: `http://127.0.0.1:${srv.address().port}/3d/mecz3d-nowy/`, zamknij: () => srv.close() };
}
if (process.argv[1] === new URL(import.meta.url).pathname) console.log((await serwer(Number(process.argv[2] ?? 8080))).url + "nowa.html");
