/* ربات تلگرام صورت‌حساب — یک Worker مستقل روی Cloudflare.
   مینی‌اپ را باز می‌کند و لینک مشترک را با کلید همگام‌سازی می‌دهد.
   متغیرهای لازم در Settings → Variables and Secrets:
     BOT_TOKEN   توکن ربات از @BotFather
     MINIAPP_URL آدرس سایت، مثل https://sorathesab.pages.dev
     SHARED_KEY  همان کلید همگام‌سازی (اختیاری ولی توصیه‌شده)
     SECRET      یک عبارت تصادفی؛ در آدرس webhook می‌آید (?s=…)
     ALLOW       شناسهٔ چت‌های مجاز، با کاما (اختیاری)
*/

const API = "https://api.telegram.org";

function done() {
  return new Response(JSON.stringify({ ok: true }), {
    headers: { "content-type": "application/json" },
  });
}

async function tg(env, method, payload) {
  try {
    const res = await fetch(`${API}/bot${env.BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { ok: false };
  }
}

function appUrl(env) {
  const base = String(env.MINIAPP_URL || "").replace(/\/+$/, "");
  const key = String(env.SHARED_KEY || "").trim();
  if (!base) return "";
  return key ? `${base}/#k=${encodeURIComponent(key)}` : `${base}/`;
}

function webAppButton(url, text) {
  return { inline_keyboard: [[{ text, web_app: { url } }]] };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET") {
      // بررسی سلامت بدون لو دادن هیچ رازی: فقط می‌گوید توکن هست یا نه.
      return new Response(
        JSON.stringify({
          ok: true,
          service: "sorathesab-bot",
          tokenSet: Boolean(env.BOT_TOKEN),
          appSet: Boolean(env.MINIAPP_URL),
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    }
    if (env.SECRET && url.searchParams.get("s") !== env.SECRET) {
      return new Response("forbidden", { status: 403 });
    }
    if (!env.BOT_TOKEN) return new Response("BOT_TOKEN missing", { status: 500 });

    let update = null;
    try {
      update = await request.json();
    } catch {
      return done();
    }

    const msg = update && (update.message || update.edited_message);
    if (!msg || !msg.chat) return done();

    const chatId = msg.chat.id;
    const text = String(msg.text || "").trim();
    const cmd = (text.split(/\s+/)[0] || "").split("@")[0].toLowerCase();

    const allow = String(env.ALLOW || "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    if (allow.length && !allow.includes(String(chatId))) {
      await tg(env, "sendMessage", { chat_id: chatId, text: "این ربات خصوصی است." });
      return done();
    }

    const link = appUrl(env);
    if (!link) {
      await tg(env, "sendMessage", {
        chat_id: chatId,
        text: "آدرس برنامه در متغیر MINIAPP_URL تنظیم نشده است.",
      });
      return done();
    }

    const faOpen = ["باز", "صورتحساب", "صورت‌حساب", "برنامه", "شروع", "open", "app"].includes(text);
    if (cmd === "/start" || cmd === "/app" || cmd === "/open" || faOpen) {
      await tg(env, "setChatMenuButton", {
        chat_id: chatId,
        menu_button: { type: "web_app", text: "صورت‌حساب", web_app: { url: link } },
      });
      const who = msg.from && msg.from.first_name ? ` ${msg.from.first_name}` : "";
      await tg(env, "sendMessage", {
        chat_id: chatId,
        text: `سلام${who}!\nصورت‌حساب آماده است. با دکمهٔ پایین بازش کنید؛ شما و همکارتان یک دفتر مشترک می‌بینید.\n\nدکمهٔ «صورت‌حساب» پایین صفحه هم از این به بعد برنامه را باز می‌کند.`,
        reply_markup: webAppButton(link, "باز کردن صورت‌حساب"),
      });
      return done();
    }

    if (cmd === "/link") {
      await tg(env, "sendMessage", {
        chat_id: chatId,
        text: link,
        reply_markup: webAppButton(link, "باز کردن"),
      });
      return done();
    }

    if (cmd === "/key") {
      const key = String(env.SHARED_KEY || "").trim();
      await tg(env, "sendMessage", {
        chat_id: chatId,
        text: key
          ? `کلید مشترک:\n${key}\n\nدر برنامه: تنظیمات ← همگام‌سازی ← کلید مشترک.`
          : "کلید مشترکی تنظیم نشده. در متغیر SHARED_KEY یک عبارت بگذارید.",
      });
      return done();
    }

    if (cmd === "/id") {
      await tg(env, "sendMessage", { chat_id: chatId, text: `شناسهٔ این چت: ${chatId}` });
      return done();
    }

    if (cmd === "/help") {
      await tg(env, "sendMessage", {
        chat_id: chatId,
        text:
          "/start باز کردن برنامه\n/link گرفتن لینک\n/key نمایش کلید همگام‌سازی\n/id شناسهٔ چت\n\n" +
          "هر دو نفر همان دفتر را می‌بینند؛ فاکتورهایی که جدا می‌سازید کنار هم می‌مانند.",
        reply_markup: webAppButton(link, "باز کردن صورت‌حساب"),
      });
      return done();
    }

    await tg(env, "sendMessage", {
      chat_id: chatId,
      text: "برای شروع /start را بزنید.",
      reply_markup: webAppButton(link, "باز کردن صورت‌حساب"),
    });
    return done();
  },
};
