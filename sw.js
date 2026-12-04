/* Service worker: همیشه از شبکه می‌خواند و فقط در حالت آفلاین به حافظه برمی‌گردد. */
const CACHE = "sorathesab-v3";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./assets/theme.css",
  "./src/app.js",
  "./src/model.js",
  "./src/pdf.js",
  "./src/store.js",
  "./src/sync.js",
  "./src/ui.js",
  "./src/sheet.js",
  "./src/seed.js",
  "./src/views/invoices.js",
  "./src/views/editor.js",
  "./src/views/goods.js",
  "./src/views/manage.js",
];

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .catch(() => {}),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches
          .open(CACHE)
          .then((cache) => cache.put(req, copy))
          .catch(() => {});
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit || caches.match("./index.html"))),
  );
});
