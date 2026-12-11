/* صفحهٔ خانه: نمای کلی، یادآوری سررسیدها و میان‌برهای کارهای روزمره. */
import {
  dayTitle,
  invTitle,
  jDiff,
  jPretty,
  jToday,
  money,
  shortMoney,
  toFa,
  totals,
} from "../model.js";
import { series, statusSplit } from "../stats.js";
import * as store from "../store.js";
import { escAttr, icon } from "../ui.js";
import { openNewEntry } from "./goods.js";

const STATUS_LABEL = { draft: "پیش‌نویس", sent: "ارسال‌شده", paid: "پرداخت‌شده" };

function greetHtml() {
  const s = store.state.settings;
  const first = String(s.issuer || "").trim().split(/\s+/)[0] || "";
  return `<div class="greet">
    <div>
      <h1>سلام${first ? "، " + escAttr(first) : ""}</h1>
      <p>${dayTitle(jToday())}</p>
    </div>
    <span class="greet-mark">${icon("spark")}</span>
  </div>`;
}

function heroHtml() {
  const s = store.state.settings;
  const list = store.state.invoices;
  const split = statusSplit(list);
  const bars = series(list, 6);
  const max = Math.max(...bars.map((b) => b.total), 1);
  const count = list.length;

  return `<section class="hero hero--home">
    <div class="hero-head">
      <div style="min-width:0">
        <p class="hero-label">در انتظار پرداخت</p>
        <p class="hero-value">${money(split.sent.total, s.sep)}<span>${escAttr(s.unit)}</span></p>
        <p class="hero-unit">${split.sent.count ? `${toFa(split.sent.count)} صورت‌حساب ارسال‌شده` : "همه تسویه شده"}</p>
      </div>
      <span class="hero-badge">${icon("wallet")}</span>
    </div>
    <div class="spark" aria-hidden="true">
      ${bars
        .map(
          (b) =>
            `<div class="spark-col"><div class="spark-bar${b.now ? " is-now" : ""}" style="height:${Math.max(
              4,
              Math.round((b.total / max) * 100),
            )}%"></div><span class="spark-lb">${b.label}</span></div>`,
        )
        .join("")}
    </div>
    <div class="hero-foot">
      <div class="hero-cell"><p>پرداخت‌شده</p><b>${split.paid.total ? shortMoney(split.paid.total) : "—"}</b></div>
      <div class="hero-cell"><p>پیش‌نویس</p><b>${split.draft.count ? toFa(split.draft.count) : "—"}</b></div>
      <div class="hero-cell"><p>کل فاکتورها</p><b>${count ? toFa(count) : "—"}</b></div>
    </div>
  </section>`;
}

function dueList() {
  const today = jToday();
  return store.state.invoices
    .filter((i) => i.status !== "paid" && i.dueDate)
    .map((i) => ({ inv: i, d: jDiff(today, i.dueDate) }))
    .filter((x) => x.d <= 7)
    .sort((a, b) => a.d - b.d);
}

function remindersHtml() {
  const rows = dueList().slice(0, 3);
  if (!rows.length) return "";
  const late = rows.filter((r) => r.d < 0).length;
  return `<section class="card card-pad stack-sm">
    <div class="card-head" style="padding:0">
      <h2 style="flex:1">${late ? "سررسید گذشته" : "نزدیک سررسید"}</h2>
      <span class="pill ${late ? "pill--late" : "pill--soon"}">${toFa(rows.length)} مورد</span>
    </div>
    ${rows
      .map(({ inv, d }) => {
        const s = store.state.settings;
        return `<button type="button" class="rem" data-act="open" data-id="${escAttr(inv.id)}">
          <span class="rem-ic ${d < 0 ? "is-late" : ""}">${icon(d < 0 ? "alert" : "clock")}</span>
          <span class="grow">
            <p>${escAttr(toFa(invTitle(inv, store.state.companies)))}</p>
            <small>${d < 0 ? `${toFa(-d)} روز گذشته` : d === 0 ? "امروز" : `${toFa(d)} روز مانده`} · ${jPretty(inv.dueDate)}</small>
          </span>
          <b class="rem-amt">${money(totals(inv).total, s.sep)}</b>
        </button>`;
      })
      .join("")}
  </section>`;
}

const QUICK = [
  { id: "new", icon: "plus", title: "صورت‌حساب جدید", sub: "صدور و چاپ" },
  { id: "goodsNew", icon: "box", title: "ثبت ورود کالا", sub: "دفتر کالا" },
  { id: "newCompany", icon: "building", title: "شرکت جدید", sub: "طرف‌حساب" },
  { id: "reports", icon: "chart", title: "گزارش‌ها", sub: "آمار و فروش" },
];

function quickHtml() {
  return `<div class="quick">
    ${QUICK.map(
      (q) => `<button type="button" class="tile" data-act="${q.id}">
        <span class="tile-ic">${icon(q.icon)}</span>
        <span><b>${q.title}</b><span>${q.sub}</span></span>
      </button>`,
    ).join("")}
  </div>`;
}

function recentHtml() {
  const list = store.state.invoices.slice(0, 3);
  const s = store.state.settings;
  if (!list.length) {
    return `<div class="empty">
      <div class="empty-icon">${icon("invoices")}</div>
      <h2 class="empty-title">اولین صورت‌حساب را بسازید</h2>
      <p class="empty-text">یک شرکت اضافه کنید، ورود کالا را ثبت کنید و در چند ثانیه فاکتور آمادهٔ چاپ داشته باشید.</p>
      <div class="empty-actions">
        <button class="btn btn-primary" data-act="new">${icon("plus")} شروع</button>
        <button class="btn" data-act="sample">نمونهٔ آماده</button>
      </div>
    </div>`;
  }
  return `<section class="card card-pad stack-sm">
    <div class="card-head" style="padding:0">
      <h2 style="flex:1">آخرین صورت‌حساب‌ها</h2>
      <button type="button" class="btn btn-sm btn-soft" data-act="list">همه</button>
    </div>
    <div class="mini-list">
      ${list
        .map(
          (i) => `<button type="button" class="mini" data-act="open" data-id="${escAttr(i.id)}">
            <span class="mini-top">
              <b>${escAttr(toFa(invTitle(i, store.state.companies)))}</b>
              <span class="pill pill--${i.status || "draft"}">${STATUS_LABEL[i.status || "draft"]}</span>
            </span>
            <span class="mini-bottom">
              <small>${toFa(i.date)}</small>
              <b class="amount">${money(totals(i).total, s.sep)}<small>${escAttr(i.unit || s.unit)}</small></b>
            </span>
          </button>`,
        )
        .join("")}
    </div>
  </section>`;
}

function footHtml() {
  const sync = store.state.sync;
  const shared = sync.mode !== "local";
  const label = shared
    ? sync.status === "saved"
      ? "همگام با سرور"
      : sync.status === "offline"
        ? "آفلاین — داده روی همین گوشی"
        : "در حال همگام‌سازی"
    : "داده‌ها فقط روی همین گوشی ذخیره می‌شوند";
  return `<p class="home-foot">${icon(shared ? "check-circle" : "info")}<span>${label}</span>
    ${shared ? `<button type="button" class="link-btn" data-act="sync">همگام‌سازی</button>` : `<button type="button" class="link-btn" data-act="settings">پشتیبان</button>`}</p>`;
}

export function html() {
  return `<div class="stack">
    ${greetHtml()}
    ${heroHtml()}
    ${quickHtml()}
    ${remindersHtml()}
    ${recentHtml()}
    ${footHtml()}
    <div style="height:26px"></div>
  </div>`;
}

const ACTIONS = {
  new: () => {
    if (!store.state.companies.length) {
      store.openCompanyForm();
      return;
    }
    store.openNew();
  },
  goodsNew: () => {
    store.go("goods");
    openNewEntry();
  },
  newCompany: () => store.openCompanyForm(),
  reports: () => store.go("reports"),
  list: () => store.go("list"),
  settings: () => store.go("settings"),
  open: (_el, id) => store.openDetail(id),
  sample: () => store.addSample(),
  sync: () => void store.syncNow(),
};

export function mount(root) {
  root.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const fn = ACTIONS[el.dataset.act];
    if (!fn) return;
    e.preventDefault();
    fn(el, el.dataset.id);
  });
}
