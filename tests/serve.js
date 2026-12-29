// Serves build/ with the same security headers Netlify sends.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain" };
const toml = await readFile("netlify.toml", "utf8");
const headers = Object.fromEntries(
  [...toml.split('for = "/*"')[1].split("[[headers]]")[0].matchAll(/^\s*([\w-]+) = "(.+)"$/gm)].map((m) => [m[1], m[2]])
);

createServer(async (req, res) => {
  const path = normalize(new URL(req.url, "http://localhost").pathname);
  const file = path.endsWith("/") ? join(path, "index.html") : path;
  try {
    const body = await readFile(join("build", file));
    res.writeHead(200, { ...headers, "Content-Type": types[extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    res.writeHead(404, { ...headers, "Content-Type": types[".html"] }).end(await readFile("build/404.html"));
  }
}).listen(4173);
