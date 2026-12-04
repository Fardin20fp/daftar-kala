/* سرور همگام‌سازی روی Cloudflare — یک Worker تنهای D1.
   ساخت از روی گوشی، بدون نصب هیچ چیز:
   1) dash.cloudflare.com ← Workers & Pages ← Create ← Worker ← نام: sorathesab-sync ← Deploy
   2) Edit code ← همهٔ این فایل را جای نمونه بگذارید ← Deploy
   3) D1 ← Create ← نام: sorathesab ← بعد در همین Worker:
      Settings ← Bindings ← Add ← D1 database ← Variable name: DB ← sorathesab
      Settings ← Variables ← Add ← نام: SHARED_KEY ← یک عبارت طولانی و محرمانه (Encrypt)
   4) در D1 ← Console این را یک بار اجرا کنید:
      CREATE TABLE IF NOT EXISTS doc (id TEXT PRIMARY KEY, rev INTEGER NOT NULL DEFAULT 0,
        payload TEXT NOT NULL, updated_at INTEGER NOT NULL);
   5) آدرس Worker (مثل https://sorathesab-sync.نام.workers.dev) را در برنامه،
      تنظیمات ← همگام‌سازی ← «آدرس سرور» بگذارید و همان SHARED_KEY را در «کلید مشترک».

   همین فایل برای Cloudflare Pages (به‌نام _worker.js) هم کار می‌کند. */

const ROW = "main";

function cors(extra) {
  return {
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "content-type, x-key",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-max-age": "86400",
    "cache-control": "no-store",
    ...extra,
  };
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: cors({ "content-type": "application/json; charset=utf-8" }),
  });
}

async function docApi(request, env) {
  if (!env.SHARED_KEY) return json({ error: "setup", detail: "SHARED_KEY is not set" }, 503);
  if (!env.DB) return json({ error: "setup", detail: "D1 binding DB is missing" }, 503);

  const key = request.headers.get("x-key") || "";
  if (key !== env.SHARED_KEY) return json({ error: "unauthorized" }, 401);

  if (request.method === "GET") {
    const row = await env.DB.prepare("SELECT rev, payload FROM doc WHERE id = ?").bind(ROW).first();
    if (!row) return json({ rev: 0, data: null });
    let data = null;
    try {
      data = JSON.parse(row.payload);
    } catch {
      data = null;
    }
    return json({ rev: Number(row.rev) || 0, data });
  }

  if (request.method === "POST") {
    const body = await request.json().catch(() => null);
    if (!body || typeof body.rev !== "number" || !body.data || typeof body.data !== "object") {
      return json({ error: "bad_request" }, 400);
    }
    const payload = JSON.stringify(body.data);
    if (payload.length > 1500000) return json({ error: "too_large" }, 413);

    const row = await env.DB.prepare("SELECT rev, payload FROM doc WHERE id = ?").bind(ROW).first();

    if (!row) {
      await env.DB.prepare("INSERT INTO doc (id, rev, payload, updated_at) VALUES (?, ?, ?, ?)")
        .bind(ROW, 1, payload, Date.now())
        .run();
      return json({ rev: 1 });
    }

    const current = Number(row.rev) || 0;
    if (body.rev !== current) {
      let data = null;
      try {
        data = JSON.parse(row.payload);
      } catch {
        data = null;
      }
      return json({ conflict: true, rev: current, data }, 409);
    }

    const next = current + 1;
    await env.DB.prepare("UPDATE doc SET rev = ?, payload = ?, updated_at = ? WHERE id = ?")
      .bind(next, payload, Date.now(), ROW)
      .run();
    return json({ rev: next });
  }

  return json({ error: "method_not_allowed" }, 405);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors() });
    }

    if (url.pathname === "/api/doc") {
      try {
        return await docApi(request, env);
      } catch (err) {
        return json({ error: "server", detail: String((err && err.message) || err) }, 500);
      }
    }

    /* روی Pages فایل‌های خود برنامه سرو می‌شوند. */
    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Not found", { status: 404, headers: cors() });
  },
};
