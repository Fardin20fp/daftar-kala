/* Service worker: فایل‌های کد را هیچ‌وقت از کش کهنه نمی‌دهد؛ فقط برای آفلاین.
   اگر شبکه خطا داد، نسخهٔ سالم قبلی از حافظه می‌آید. */

const CACHE = "sorathesab-v6";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./favicon.png",
  "./apple-touch-icon.png",
  "./assets/theme.css",
  "./src/app.js",
  "./src/datepicker.js",
  "./src/model.js",
  "./src/pdf.js",
  "./src/stats.js",
  "./src/store.js",
  "./src/sync.js",
  "./src/telegram.js",
  "./src/ui.js",
  "./src/sheet.js",
  "./src/seed.js",
  "./src/views/company.js",
  "./src/views/editor.js",
  "./src/views/goods.js",
  "./src/views/home.js",
  "./src/views/invoices.js",
  "./src/views/manage.js",
  "./src/views/reports.js",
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

/** کد و صفحه همیشه از شبکه تازه؛ حافظه فقط پشتیبان آفلاین است. */
function isCode(url) {
  return /\.(js|css|json|webmanifest)$/i.test(url.pathname);
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const code = isCode(url);

  event.respondWith(
    fetch(req, { cache: code ? "reload" : "default" })
      .then((res) => {
        if (res && res.ok && !code) {
          const copy = res.clone();
          caches
            .open(CACHE)
            .then((cache) => cache.put(req, copy))
            .catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then((hit) => {
          if (hit) return hit;
          /* برای فایل کد، صفحهٔ HTML برنگردان؛ خطای شبکه بده تا مرورگر دوباره تلاش کند. */
          if (code) return new Response("", { status: 504, statusText: "offline" });
          return caches.match("./index.html").then((page) => page || new Response("", { status: 504 }));
        }),
      ),
  );
});
