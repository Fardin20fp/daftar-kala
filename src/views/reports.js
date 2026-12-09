/* گزارش‌ها: روند ماهانه، سهم شرکت‌ها، وضعیت و خدمات پرتکرار. */
import { esc, jToday, money, shortMoney, toFa, totals } from "../model.js";
import { MONTH_SHORT, byCompany, growth, series, statusSplit, topServices } from "../stats.js";
import * as store from "../store.js";
import { icon, saveFile, toast } from "../ui.js";

function barsHtml(list) {
  const max = Math.max(...list.map((x) => x.total), 1);
  return `<div class="bars">
    ${list
      .map(
        (b) => `<div class="bar-col">
          <span class="bar-val">${b.total ? shortMoney(b.total) : ""}</span>
          <span class="bar" style="height:${Math.max(3, Math.round((b.total / max) * 100))}%${b.now ? ";outline:2px solid var(--brand-soft);outline-offset:2px" : ""}"></span>
          <span class="bar-lb">${b.label}</span>
        </div>`,
      )
      .join("")}
  </div>`;
}

function donutHtml(split) {
  const sum = split.draft.total + split.sent.total + split.paid.total || 1;
  const a = (split.paid.total / sum) * 360;
  const b = a + (split.sent.total / sum) * 360;
  return `<div class="donut" style="background:conic-gradient(var(--ok) 0 ${a}deg,var(--brand) ${a}deg ${b}deg,var(--warn) ${b}deg 360deg)">
    <span class="donut-hole"><b>${toFa(split.draft.count + split.sent.count + split.paid.count)}</b><small>فاکتور</small></span>
  </div>`;
}

function exportCsv() {
  const { invoices, companies, settings } = store.state;
  const head = ["شماره", "تاریخ", "سررسید", "شرکت", "وضعیت", "ردیف", `مبلغ (${settings.unit})`];
  const label = { draft: "پیش‌نویس", sent: "ارسال‌شده", paid: "پرداخت‌شده" };
  const rows = invoices.map((i) => [
    i.no,
    i.date,
    i.dueDate || "",
    (companies.find((c) => c.id === i.clientId) || {}).name || i.clientName || "",
    label[i.status] || "",
    (i.items || []).length,
    totals(i).total,
  ]);
  const csv =
    "\ufeff" +
    [head, ...rows]
      .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
      .join("\r\n");
  void saveFile(`sorathesab-invoices-${jToday().replace(/\//g, "-")}.csv`, new Blob([csv], { type: "text/csv;charset=utf-8" }));
  toast("فایل CSV آماده شد.");
}

export function html() {
  const { invoices, companies, settings } = store.state;
  const months = series(invoices, 6, { short: true });
  const sum = months.reduce((a, x) => a + x.total, 0);
  const active = months.filter((x) => x.total > 0).length;
  const g = growth(months);
  const split = statusSplit(invoices);
  const cos = byCompany(invoices, companies).slice(0, 6);
  const serv = topServices(invoices, 5);
  const maxServ = serv.length ? serv[0].total : 1;
  const allMonths = series(invoices, 12, { short: true });

  return `<div class="stack">
    <h1 class="row-title" style="margin:0">گزارش‌ها</h1>

    <div class="kpis">
      <div class="kpi"><small>۶ ماه اخیر</small><b>${shortMoney(sum)}</b></div>
      <div class="kpi"><small>میانگین ماه</small><b>${shortMoney(active ? Math.round(sum / active) : 0)}</b></div>
      <div class="kpi"><small>رشد ماه</small><b style="color:${g >= 0 ? "var(--ok)" : "var(--bad)"}">${toFa(
        Math.abs(g),
      )}٪ ${g >= 0 ? "↑" : "↓"}</b></div>
    </div>

    <section class="card card-pad stack-sm">
      <div class="card-head" style="padding:0"><h2 style="flex:1">روند ماهانه</h2>
        <span class="muted tiny">${toFa(12)} ماه</span></div>
      ${barsHtml(allMonths)}
      <p class="muted tiny" style="margin:0">جمع مبلغ صورت‌حساب‌های ارسال‌شده و پرداخت‌شده (پیش‌نویس‌ها حساب نمی‌شوند).</p>
    </section>

    <section class="card card-pad stack-sm">
      <div class="card-head" style="padding:0"><h2 style="flex:1">وضعیت صورت‌حساب‌ها</h2></div>
      <div style="display:flex;align-items:center;gap:16px">
        ${donutHtml(split)}
        <div class="donut-legend">
          <p><i style="background:var(--ok)"></i> پرداخت‌شده <b>${money(split.paid.total, settings.sep)}</b></p>
          <p><i style="background:var(--brand)"></i> ارسال‌شده <b>${money(split.sent.total, settings.sep)}</b></p>
          <p><i style="background:var(--warn)"></i> پیش‌نویس <b>${toFa(split.draft.count)} مورد</b></p>
        </div>
      </div>
    </section>

    <section class="card card-pad stack-sm">
      <div class="card-head" style="padding:0"><h2 style="flex:1">سهم شرکت‌ها</h2></div>
      ${
        cos.length
          ? cos
              .map(
                (c) => `<div class="share-row">
                  <div class="share-top"><span>${esc(c.name)}</span><b>${money(c.total, settings.sep)}</b></div>
                  <div class="share"><i style="width:${Math.max(4, c.share)}%"></i></div>
                </div>`,
              )
              .join("")
          : `<p class="muted tiny" style="margin:0">هنوز داده‌ای نیست.</p>`
      }
    </section>

    <section class="card card-pad stack-sm">
      <div class="card-head" style="padding:0"><h2 style="flex:1">خدمات پرتکرار</h2></div>
      ${
        serv.length
          ? serv
              .map(
                (x) => `<div class="share-row">
                  <div class="share-top"><span>${esc(x.name)}</span><b>${money(x.total, settings.sep)}</b></div>
                  <div class="share"><i style="width:${Math.max(4, Math.round((x.total / maxServ) * 100))}%"></i></div>
                </div>`,
              )
              .join("")
          : `<p class="muted tiny" style="margin:0">هنوز داده‌ای نیست.</p>`
      }
    </section>

    <button class="btn btn-block" data-r="csv">${icon("download")} خروجی CSV همهٔ صورت‌حساب‌ها</button>
    <div style="height:6px"></div>
  </div>`;
}

export function mount(root) {
  root.addEventListener("click", (e) => {
    const el = e.target.closest("[data-r]");
    if (!el) return;
    if (el.dataset.r === "csv") exportCsv();
  });
}
