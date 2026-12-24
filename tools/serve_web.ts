// Kleiner lokaler Webserver für den Browser-Build (build/web).
// Aufruf: bun run tools/serve_web.ts   (Port über PORT änderbar, Standard 8787)
import { join, extname, normalize } from "node:path";

const ROOT = join(import.meta.dir, "..", "build", "web");
const PORT = Number(process.env.FARMGAME_PORT ?? 8787);
const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".wasm": "application/wasm",
  ".pck": "application/octet-stream",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".ico": "image/x-icon",
};

const server = Bun.serve({
  hostname: "127.0.0.1",
  port: PORT,
  async fetch(req: Request): Promise<Response> {
    const url = new URL(req.url);
    let path = decodeURIComponent(url.pathname);
    if (path === "/") path = "/index.html";
    const filePath = normalize(join(ROOT, path));
    if (!filePath.startsWith(ROOT)) return new Response("Forbidden", { status: 403 });
    const file = Bun.file(filePath);
    if (!(await file.exists())) return new Response("Not found", { status: 404 });
    const type = MIME[extname(filePath)] ?? "application/octet-stream";
    return new Response(file, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "no-store",
      },
    });
  },
});
console.log(`Farmgame Web-Vorschau: http://127.0.0.1:${server.port}/ (Wurzel: ${ROOT})`);
