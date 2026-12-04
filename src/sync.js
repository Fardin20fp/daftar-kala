/* لایهٔ همگام‌سازی: یک سند مشترک روی Cloudflare (Worker + D1).
   آدرس سرور اختیاری است؛ اگر خالی باشد، همان دامنهٔ خود برنامه فرض می‌شود.
   اگر سروری نباشد، برنامه بی‌صدا در حالت محلی کار می‌کند. */

const KEY_LS = "sorathesab_sync_key_v1";
const URL_LS = "sorathesab_sync_url_v1";

function read(name) {
  try {
    return localStorage.getItem(name) || "";
  } catch {
    return "";
  }
}

function write(name, value) {
  try {
    if (value) localStorage.setItem(name, value);
    else localStorage.removeItem(name);
  } catch {
    /* بی‌حافظه */
  }
}

let key = read(KEY_LS);
let base = read(URL_LS);

export function hasKey() {
  return key.length > 0;
}

export function getKey() {
  return key;
}

export function setKey(value) {
  key = String(value || "").trim();
  write(KEY_LS, key);
}

export function getUrl() {
  return base;
}

/** آدرس سرور را ذخیره می‌کند؛ مثل https://sorathesab-sync.you.workers.dev */
export function setUrl(value) {
  base = String(value || "").trim().replace(/\/+$/, "");
  write(URL_LS, base);
}

function code(name) {
  const e = new Error(name);
  e.code = name;
  return e;
}

function endpoint() {
  if (base) return `${base}/api/doc`;
  return new URL("api/doc", location.href).href;
}

export function sameOrigin() {
  return !base || base.startsWith(location.origin);
}

async function call(method, body) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) throw code("offline");
  let res;
  try {
    res = await fetch(endpoint(), {
      method,
      mode: "cors",
      cache: "no-store",
      headers: body
        ? { "content-type": "application/json", "x-key": key }
        : { "x-key": key },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw code("offline");
  }

  if (res.status === 401 || res.status === 403) throw code("auth");
  if (res.status === 503) throw code("setup");
  if (res.status === 404 || res.status === 405) throw code("noapi");
  if (res.status === 409) {
    const j = await res.json().catch(() => ({}));
    return { conflict: true, rev: Number(j.rev) || 0, data: j.data ?? null };
  }
  if (!res.ok) throw code("http");

  try {
    return await res.json();
  } catch {
    throw code("noapi");
  }
}

export async function pull() {
  const j = await call("GET");
  return { rev: Number(j.rev) || 0, data: j.data ?? null };
}

export async function push(rev, data) {
  const j = await call("POST", { rev, data });
  if (j && j.conflict) return { conflict: true, rev: Number(j.rev) || 0, data: j.data ?? null };
  return { rev: Number(j.rev) || rev + 1 };
}

