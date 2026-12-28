import { cp, mkdir, copyFile } from "node:fs/promises";
import { files } from "./files.mjs";
import { buildGlass } from './glass.mjs';
const root = new URL("../", import.meta.url),
  dist = new URL("dist/", root);
await mkdir(dist, { recursive: true });
await buildGlass();
await Promise.all(
  files.map((name) => copyFile(new URL(name, root), new URL(name, dist))),
);
await cp(new URL("assets/", root), new URL("assets/", dist), {
  recursive: true,
});
console.log("Aplikasi statis siap di dist/.");
