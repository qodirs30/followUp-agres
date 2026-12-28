// Bump RELEASE for every deployment that changes any shell resource. Deploy sw.js last.
const RELEASE = "2.3.1-bottom-nav";
const SCOPE = self.registration.scope;
const PREFIX = `agres-followup:${SCOPE}:shell:`;
const CACHE = `${PREFIX}${RELEASE}`;
const absolute = (path) => new URL(path, SCOPE).href;
const INDEX = absolute("index.html");
const shell = new Set(
  [
    "index.html",
    "app.js",
    "glass.js",
    "glass.css",
    "manage.js",
    "projects.js",
    "projects.css",
    "style.css",
    "manage.css",
    "core.js",
    "icons.js",
    "manifest.webmanifest",
    "assets/logo.svg",
    "assets/whatsapp.png",
    "assets/logo-mark.svg",
    "assets/favicon.svg",
    "assets/favicon-32.png",
    "assets/icon-180.png",
    "assets/icon-192.png",
    "assets/icon-512.png",
    "assets/icon-maskable-512.png",
    "assets/fonts/inter.woff2",
    "assets/fonts/jetbrains-mono.woff2",
  ].map(absolute),
);

self.addEventListener("install", (event) => {
  // Atomic install: an incomplete deployment must not replace the previous offline shell.
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(
          Array.from(shell, (url) => new Request(url, { cache: "reload" })),
        ),
      ),
  );
  // Let the browser activate updates after all tabs using the previous shell close.
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name.startsWith(PREFIX) && name !== CACHE)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.headers.has("range")) return;
  const url = new URL(request.url);
  url.search = "";
  url.hash = ""; // All hash routes navigate to the same cached application shell.
  let key = url.href;
  if (request.mode === "navigate" && key === SCOPE) key = INDEX;
  // Keep customer data, external links and other origin resources out of this cache.
  if (!shell.has(key)) return;
  event.respondWith(
    caches
      .open(CACHE)
      .then(async (cache) => (await cache.match(key)) || fetch(request)),
  );
});
