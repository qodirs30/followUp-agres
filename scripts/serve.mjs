// Only serve public application files and the two generated browser bundles.
import { buildGlass, glassFiles } from './glass.mjs';
await buildGlass();
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { files } from "./files.mjs";
import chat from '../api/chat.js';
const port = Number(process.env.PORT || 4173);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain; charset=utf-8",
};
http
  .createServer(async (req, res) => {
    try {
      let name =
        new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
      if (name === 'api/chat') return await chat(req,res);
      if (
        !["GET", "HEAD"].includes(req.method) ||
        (!files.includes(name) && !glassFiles.includes(name) &&
          !/^assets\/(?:fonts\/)?[a-zA-Z0-9_.-]+\.(?:svg|png|woff2|txt)$/.test(
            name,
          ))
      ) {
        res.writeHead(404).end();
        return;
      }
      const content = await readFile(new URL((glassFiles.includes(name) ? '../dist/' : '../') + name, import.meta.url));
      res
        .writeHead(200, {
          "Content-Type": mime[extname(name)],
          "Cache-Control": "no-cache",
          "X-Content-Type-Options": "nosniff",
        })
        .end(req.method === "HEAD" ? undefined : content);
    } catch {
      res.writeHead(404).end();
    }
  })
  .listen(port, "127.0.0.1", () =>
    console.log(`Agres FollowUp: http://localhost:${port}`),
  );
