/* پوستهٔ برنامه: سربرگ، نوار پایین و مسیریابی. */
import { SHEET_CSS } from "./sheet.js";
import * as store from "./store.js";
import { icon } from "./ui.js";
import * as goods from "./views/goods.js";
import * as invoices from "./views/invoices.js";
import * as manage from "./views/manage.js";
import * as editor from "./views/editor.js";

const style = document.createElement("style");
style.textContent = SHEET_CSS;
document.head.appendChild(style);

const TABS = [
  { id: "list", label: "فاکتورها", icon: "invoices" },
  { id: "goods", label: "کالا", icon: "box" },
  { id: "fab", label: "صدور", icon: "plus" },
  { id: "companies", label: "شرکت‌ها", icon: "building" },
  { id: "settings", label: "تنظیمات", icon: "sliders" },
];

const MODULES = {
  list: invoices,
  detail: invoices,
  edit: editor,
  goods,
  companies: manage,
  settings: manage,
};

function activeTab(view) {
  if (view === "detail") return "list";
  return view;
}

function headerHtml() {
  const s = store.state.settings;
  return `<header class="topbar">
    <div class="topbar-inner">
      <div class="topbar-mark">ص</div>
      <div class="topbar-titles">
        <h1 class="topbar-title">صورت‌حساب</h1>
        <p class="topbar-sub">${s.tagline || "دفتر کالا و صدور فاکتور"}</p>
      </div>
      <div class="topbar-actions">
        <button class="icon-btn" data-app="theme" aria-label="تغییر حالت روشن و تاریک">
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
        return `<button class="tab${active === t.id ? " is-active" : ""}" data-app="tab" data-value="${t.id}"${
          active === t.id ? ' aria-current="page"' : ""
        }>${icon(t.icon)}<span>${t.label}</span></button>`;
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
  app.classList.toggle("is-edit", isEdit);
  app.innerHTML = `${headerHtml()}<main class="view" id="view">${body}</main>${isEdit ? "" : tabbarHtml()}`;

  const main = document.getElementById("view");
  try {
    mod.mount(main);
  } catch (err) {
    console.error(err);
  }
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
  if (act === "new") {
    if (!store.state.companies.length) {
      store.openCompanyForm();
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

/* وقتی به اینترنت برگشتیم، یک بار هم‌گام می‌کنیم. */
window.addEventListener("online", () => {
  if (store.state.sync.mode === "shared") void store.syncNow();
});

if ("serviceWorker" in navigator && location.protocol === "https:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}
