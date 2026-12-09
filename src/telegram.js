/* پشتیبانی از تلگرام: برنامه به‌شکل Mini App داخل تلگرام باز می‌شود. */
import * as store from "./store.js";
import { toast } from "./ui.js";

function readKeyFromHash() {
  const raw = String(location.hash || "");
  const m = raw.match(/[#&]k=([^&]+)/);
  if (!m) return;
  try {
    const key = decodeURIComponent(m[1]).trim();
    if (key.length >= 8) {
      store.setSyncKey(key);
      toast("همگام‌سازی فعال شد.");
      void store.syncNow();
    }
  } catch {
    /* کلید خوانده نشد */
  }
  history.replaceState(null, "", location.pathname + location.search);
}

export function initTelegram() {
  readKeyFromHash();
  const tg = window.Telegram && window.Telegram.WebApp;
  if (!tg) return;

  try {
    tg.ready();
    tg.expand();
    tg.enableClosingConfirmation?.();
    if (tg.setHeaderColor) tg.setHeaderColor(store.state.theme === "dark" ? "#0b1211" : "#0f6e62");
    if (tg.setBackgroundColor) tg.setBackgroundColor(store.state.theme === "dark" ? "#0b1211" : "#f4f2ed");
    // رنگ‌های خود تلگرام کاربر (روشن/تاریک تلگرام) روی برنامه اثر می‌گذارند.
    const tp = tg.themeParams || {};
    if (tp.bg_color) document.documentElement.style.setProperty("--tg-bg", tp.bg_color);
    if (tp.text_color) document.documentElement.style.setProperty("--tg-text", tp.text_color);
    tg.MainButton?.hide(); // دکمهٔ اصلی تلگرام را نمی‌خواهیم؛ نوار پایین برنامه کافی است.
  } catch {
    /* نسخهٔ قدیمی تلگرام */
  }

  const back = tg.BackButton;
  if (back) {
    back.onClick(() => {
      const v = store.state.view;
      if (v === "detail" || v === "edit") store.go("list");
      else if (v === "company") store.go("companies");
      else if (v !== "home") store.go("home");
      else tg.close();
    });
    store.subscribe(() => {
      const v = store.state.view;
      if (v === "home") back.hide();
      else back.show();
    });
  }
}
