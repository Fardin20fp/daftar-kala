/* پروندهٔ هر شرکت: گردش مالی، فاکتورها و راه‌های تماس. */
import { esc, invTitle, money, toEn, toFa, totals } from "../model.js";
import * as store from "../store.js";
import { icon, toast } from "../ui.js";

function statusPill(s) {
  const label = s === "paid" ? "پرداخت‌شده" : s === "sent" ? "ارسال‌شده" : "پیش‌نویس";
  return `<span class="pill pill--${s || "draft"}">${label}</span>`;
}

export function html() {
  const { companies, invoices, settings, companyId } = store.state;
  const co = companies.find((c) => c.id === companyId);
  if (!co) {
    return `<div class="empty">
      <div class="empty-icon">${icon("alert")}</div>
      <h2 class="empty-title">شرکت پیدا نشد</h2>
      <div class="empty-actions"><button class="btn btn-primary" data-c="back">بازگشت</button></div>
    </div>`;
  }
  const mine = invoices.filter((i) => i.clientId === co.id);
  const sum = mine.reduce((a, i) => a + totals(i).total, 0);
  const pend = mine.filter((i) => i.status === "sent").reduce((a, i) => a + totals(i).total, 0);
  const paid = mine.filter((i) => i.status === "paid").reduce((a, i) => a + totals(i).total, 0);
  const phone = toEn(co.phone || "").replace(/\D/g, "");

  return `<div class="stack">
    <div style="display:flex;align-items:center;gap:8px">
      <button class="icon-btn" data-c="back" aria-label="بازگشت">${icon("chevron-right")}</button>
      <h1 class="row-title" style="flex:1;margin:0">${esc(co.name)}</h1>
      <button class="icon-btn" data-c="edit" aria-label="ویرایش">${icon("pencil")}</button>
    </div>

    <div class="card card-pad stack-sm">
      <div class="co-hero">
        <div class="avatar">${esc(String(co.name).slice(0, 1))}</div>
        <div style="flex:1;min-width:0">
          <p style="margin:0;font-weight:700">${esc(co.name)}</p>
          <p class="muted tiny" style="margin:0">${esc(co.prefix || "شرکت محترم")}${
            co.contact ? " · " + esc(co.contact) : ""
          }</p>
        </div>
      </div>
      <div class="kpis">
        <div class="kpi"><small>جمع کل</small><b>${money(sum, settings.sep)}</b></div>
        <div class="kpi"><small>در انتظار</small><b>${money(pend, settings.sep)}</b></div>
        <div class="kpi"><small>پرداخت‌شده</small><b>${money(paid, settings.sep)}</b></div>
      </div>
      <div class="grid2">
        <button class="btn btn-primary" data-c="new">${icon("plus")} صورت‌حساب جدید</button>
        ${
          phone
            ? `<a class="btn" href="https://wa.me/${phone.startsWith("0") ? "98" + phone.slice(1) : phone}" target="_blank" rel="noopener">${icon(
                "chat",
              )} واتساپ</a>`
            : `<button class="btn" data-c="edit">${icon("phone")} افزودن شماره</button>`
        }
      </div>
    </div>

    <section class="card card-pad stack-sm">
      <div class="card-head" style="padding:0"><h2 style="flex:1">صورت‌حساب‌ها</h2>
        <span class="muted tiny">${toFa(mine.length)} مورد</span></div>
      ${
        mine.length
          ? `<div class="mini-list">${mine
              .map(
                (i) => `<button type="button" class="mini" data-c="open" data-id="${esc(i.id)}">
                  <span class="mini-top"><b>${esc(toFa(invTitle(i, companies)))}</b>${statusPill(i.status)}</span>
                  <span class="mini-bottom"><small>${toFa(i.date)}</small>
                    <b class="amount">${money(totals(i).total, settings.sep)}<small>${esc(i.unit || settings.unit)}</small></b></span>
                </button>`,
              )
              .join("")}</div>`
          : `<p class="muted tiny" style="margin:0">برای این شرکت هنوز فاکتوری صادر نشده.</p>`
      }
    </section>

    <button class="btn btn-danger btn-block" data-c="del">${icon("trash")} حذف شرکت</button>
    <div style="height:8px"></div>
  </div>`;
}

let arm = false;

export function mount(root) {
  root.addEventListener("click", (e) => {
    const el = e.target.closest("[data-c]");
    if (!el) return;
    const k = el.dataset.c;
    const id = el.dataset.id;
    const co = store.state.companies.find((c) => c.id === store.state.companyId);
    if (k === "back") store.go("companies");
    else if (k === "new") store.openNew(store.state.companyId);
    else if (k === "edit" && co) store.openCompanyForm(co);
    else if (k === "open" && id) store.openDetail(id);
    else if (k === "del" && co) {
      if (!arm) {
        arm = true;
        toast("برای حذف دوباره بزنید.");
        setTimeout(() => {
          arm = false;
        }, 4000);
        return;
      }
      arm = false;
      if (store.deleteCompany(co.id)) {
        store.go("companies");
        toast("شرکت حذف شد.");
      }
    }
  });
}
