/* پوستهٔ برنامه: سربرگ، نوار پایین و مسیریابی. */
import { SHEET_CSS } from "./sheet.js";
import { toFa } from "./model.js";
import * as store from "./store.js";
import { icon, openSheet, toast } from "./ui.js";import * as goods from "./views/goods.js";
import * as invoices from "./views/invoices.js";
import * as manage from "./views/manage.js";
import * as editor from "./views/editor.js";
import * as home from "./views/home.js";
import * as reports from "./views/reports.js";
import * as company from "./views/company.js";
import { initTelegram } from "./telegram.js";

const style = document.createElement("style");
style.textContent = SHEET_CSS;
document.head.appendChild(style);

const TABS = [
  { id: "home", label: "خانه", icon: "home" },
  { id: "list", label: "فاکتورها", icon: "invoices" },
  { id: "fab", label: "صدور", icon: "plus" },
  { id: "goods", label: "کالا", icon: "box" },
  { id: "more", label: "بیشتر", icon: "grid" },
];

const MODULES = {
  home,
  list: invoices,
  detail: invoices,
  edit: editor,
  goods,
  companies: manage,
  company,
  settings: manage,
  reports,
};

const TITLES = {
  home: "خانه",
  list: "صورت‌حساب‌ها",
  detail: "صورت‌حساب",
  edit: "صورت‌حساب",
  goods: "دفتر کالا",
  companies: "شرکت‌ها",
  company: "پروندهٔ شرکت",
  settings: "تنظیمات",
  reports: "گزارش‌ها",
};

function activeTab(view) {
  if (view === "detail" || view === "edit") return "list";
  if (view === "companies" || view === "company" || view === "settings" || view === "reports") return "more";
  return view;
}

function headerHtml() {
  const s = store.state.settings;
  return `<header class="topbar">
    <div class="topbar-inner">
      <div class="topbar-mark">ص</div>
      <div class="topbar-titles">
        <h1 class="topbar-title">${TITLES[store.state.view] || "صورت‌حساب"}</h1>
        <p class="topbar-sub">${s.issuer || "صورت‌حساب"}${s.tagline ? " · " + s.tagline : ""}</p>
      </div>
      <div class="topbar-actions">
        <button class="icon-btn" data-app="theme" aria-label="حالت روشن و تاریک">
          ${store.state.theme === "dark" ? icon("sun") : icon("moon")}
        </button>
      </div>
    </div>
  </header>`;
}

function tabbarHtml() {
  const active = activeTab(store.state.view);
  return `<nav class="tabbar" aria-label="بخش‌ها">
    <div class="tabbar-inner">
      ${TABS.map((t) => {
        if (t.id === "fab") {
          return `<button class="tab-fab" data-app="new"><span class="fab-dot">${icon(
            t.icon,
          )}</span><span class="fab-text">${t.label}</span></button>`;
        }
        return `<button class="tab${active === t.id ? " is-active" : ""}" data-app="${
          t.id === "more" ? "more" : "tab"
        }" data-value="${t.id}"${active === t.id ? ' aria-current="page"' : ""}>${icon(
          t.icon,
        )}<span>${t.label}</span></button>`;
      }).join("")}
    </div>
  </nav>`;
}

function bootHtml() {
  return `<div class="boot">
    <div class="boot-mark">ص</div>
    <p class="boot-title">صورت‌حساب</p>
    <p class="boot-sub">در حال آماده‌سازی…</p>
  </div>`;
}

let lastView = "";
let lastDetail = "";

function render() {
  const app = document.getElementById("app");
  if (!app) return;
  const st = store.state;

  if (!st.ready) {
    app.innerHTML = bootHtml();
    return;
  }

  const mod = MODULES[st.view] || invoices;
  let body = "";
  try {
    body = mod.html();
  } catch (err) {
    body = `<div class="empty"><div class="empty-icon">${icon("alert")}</div>
      <h2 class="empty-title">مشکلی پیش آمد</h2>
      <p class="empty-text">${String(err && err.message ? err.message : err)}</p>
      <div class="empty-actions"><button class="btn btn-primary" data-app="tab" data-value="list">بازگشت</button></div>
    </div>`;
  }

  if (st.view === "edit" && !body) {
    store.go("list");
    return;
  }

  const isEdit = st.view === "edit";
  const anchor = `${st.view}|${st.detailId || ""}|${st.companyId || ""}`;
  const changed = anchor !== lastView;
  lastView = anchor;

  /* جای صفحه و ورودی فعال را نگه می‌داریم تا بازترسیم همان صفحه، کاربر را جا‌به‌جا نکند. */
  const keepY = window.scrollY;
  const active = document.activeElement;
  const focusKey = active && active.dataset ? active.dataset.model || "" : "";
  const focusId = active && active.id ? active.id : "";

  app.classList.toggle("is-edit", isEdit);
  app.innerHTML = `${headerHtml()}<main class="view" id="view">${body}</main>${isEdit ? "" : tabbarHtml()}`;

  if (changed) window.scrollTo({ top: 0, behavior: "instant" });
  else if (keepY > 0) window.scrollTo({ top: keepY, behavior: "instant" });

  if (!changed && (focusKey || focusId)) {
    const again = focusId
      ? document.getElementById(focusId)
      : document.querySelector(`[data-model="${focusKey}"]`);
    if (again && typeof again.focus === "function") {
      try {
        again.focus({ preventScroll: true });
      } catch {
        again.focus();
      }
    }
  }

  const main = document.getElementById("view");
  try {
    mod.mount(main);
  } catch (err) {
    console.error(err);
  }
}

/* ---------------- برگهٔ «بیشتر» ---------------- */

function moreSheet() {
  const { companies, sync } = store.state;
  const shared = sync.mode !== "local";
  const status = shared
    ? sync.status === "saved"
      ? "همگام با سرور"
      : sync.status === "offline"
        ? "آفلاین"
        : sync.status === "error"
          ? "خطا در همگام‌سازی"
          : "در حال همگام‌سازی"
    : "فقط همین گوشی";
  openSheet({
    title: "بیشتر",
    body: `<div class="menu">
      <button type="button" class="menu-item" data-more="companies">${icon("building")}
        <span>شرکت‌ها</span><span class="menu-count">${toFa(companies.length)}</span></button>
      <button type="button" class="menu-item" data-more="reports">${icon("chart")}
        <span>گزارش‌ها و آمار</span></button>
      <button type="button" class="menu-item" data-more="settings">${icon("sliders")}
        <span>تنظیمات و پشتیبان</span></button>
      <div class="menu-sep"></div>
      <button type="button" class="menu-item" data-more="help">${icon("book")}
        <span>راهنمای کوتاه</span></button>
      <p class="menu-note">${icon(shared ? "check-circle" : "info")} ${status}</p>
    </div>`,
    onMount: ({ body, close }) => {
      body.addEventListener("click", (e) => {
        const el = e.target.closest("[data-more]");
        if (!el) return;
        const k = el.dataset.more;
        close();
        if (k === "help") {
          helpSheet();
          return;
        }
        store.go(k);
      });
    },
  });
}

function helpSheet() {
  openSheet({
    title: "راهنمای کوتاه",
    body: `<div class="stack-sm guide">
      <p><b>صدور صورت‌حساب</b> از دکمهٔ وسط نوار پایین. شرکت را انتخاب کنید، ردیف‌ها را پر کنید و ذخیره کنید.</p>
      <p><b>سررسید</b> را در ویرایشگر می‌گذارید؛ در خانه و فهرست، فاکتورهای نزدیک سررسید یادآوری می‌شوند.</p>
      <p><b>چاپ و PDF</b> از صفحهٔ هر فاکتور. PDF واقعی A4 ساخته می‌شود و صورت‌حساب‌های بلند در یک صفحه جا می‌شوند.</p>
      <p><b>دفتر کالا</b> ورود کامیون‌ها را نگه می‌دارد؛ با انتخاب چند ردیف، یک صورت‌حساب آماده می‌شود.</p>
      <p><b>همکار</b> را از تنظیمات ← همگام‌سازی وصل کنید تا هر دو یک دفتر ببینید؛ یا همین برنامه را به‌شکل مینی‌اپ تلگرام باز کنید.</p>
      <p><b>پشتیبان</b> از تنظیمات گرفته می‌شود و با همان فایل برگردانده می‌شود.</p>
    </div>`,
  });
}

document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-app]");
  if (!el) return;
  const act = el.dataset.app;
  if (act === "theme") {
    store.toggleTheme();
    return;
  }
  if (act === "tab") {
    const target = el.dataset.value;
    if (!target) return;
    if (target === store.state.view) return;
    store.go(target);
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }
  if (act === "more") {
    moreSheet();
    return;
  }
  if (act === "new") {
    if (!store.state.companies.length) {
      store.openCompanyForm();
      toast("اول یک شرکت اضافه کنید.");
      return;
    }
    store.openNew();
    window.scrollTo({ top: 0, behavior: "instant" });
  }
});

const onScroll = () => {
  const bar = document.querySelector(".topbar");
  if (!bar) return;
  bar.classList.toggle("is-stuck", window.scrollY > 4);
};
window.addEventListener("scroll", onScroll, { passive: true });

store.subscribe(render);
store.init();
initTelegram();

window.addEventListener("online", () => {
  if (store.state.sync.mode === "shared") void store.syncNow();
});

/* در نسخهٔ منتشرشدهٔ FreeMilk نشان «Made with» روی نوار پایین می‌افتد؛
   یک کمی بالاتر می‌نشینیم. پیش‌نمایش نشان ندارد، پس آنجا فاصلهٔ اضافه نمی‌گذاریم. */
if (location.hostname.endsWith("freemilk.app") && !location.hostname.includes("--preview")) {
  document.documentElement.dataset.host = "freemilk";
}

if ("serviceWorker" in navigator && location.protocol === "https:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
