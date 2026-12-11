/* صفحهٔ فهرست صورت‌حساب‌ها و صفحهٔ جزئیات. */
import {
  coName,
  invTitle,
  jDiff,
  jMonthTitle,
  jPretty,
  jToday,
  money,
  toFa,
  totals,
  toEn,
  slugTitle,
  invText,
  waLink,
  accName,
  accsOf,
  shortMoney,
  isJDate,
  normDate,
} from "../model.js";
import { sheetHTML } from "../sheet.js";
import { buildCanvas, buildPdf, canvasToBlob, openPrintDoc, pdfName } from "../pdf.js";
import * as store from "../store.js";
import { icon, toast, openSheet, closeSheet, mountPreview, saveFile, copyText, shareText, escAttr } from "../ui.js";

const local = { q: "", co: "", st: "", sort: "date" };

/* ======================= LIST ======================= */

function rowsOf() {
  const { invoices, companies } = store.state;
  const q = toEn(local.q).trim();
  const list = invoices.filter((i) => {
    if (local.co && i.clientId !== local.co) return false;
    if (local.st && i.status !== local.st) return false;
    if (!q) return true;
    const hay = toEn(
      [i.no, i.title || "", coName(i, companies), i.date, ...(i.items || []).map((x) => `${x.ref} ${x.owner} ${x.desc}`)].join(" "),
    );
    return hay.includes(q);
  });
  if (local.sort === "amount") list.sort((a, b) => totals(b).total - totals(a).total);
  else if (local.sort === "company") list.sort((a, b) => coName(a, companies).localeCompare(coName(b, companies), "fa"));
  return list;
}

/** سررسید: منفی یعنی گذشته. */
function dueOf(inv) {
  if (!inv.dueDate || inv.status === "paid") return null;
  return jDiff(jToday(), inv.dueDate);
}

function dueBanner(inv) {
  const d = dueOf(inv);
  if (d === null) return "";
  const late = d < 0;
  const text =
    d === 0 ? "سررسید همین امروز است" : late ? `${toFa(-d)} روز از سررسید گذشته` : `${toFa(d)} روز تا سررسید`;
  return `<div class="banner ${late ? "banner--bad" : "banner--warn"}">
    ${icon(late ? "alert" : "clock")}
    <div><b>${text}</b><span>${jPretty(inv.dueDate)}</span></div>
  </div>`;
}

function summary() {
  let pend = 0;
  let paid = 0;
  let drafts = 0;
  for (const i of store.state.invoices) {
    const t = totals(i).total;
    if (i.status === "sent") pend += t;
    else if (i.status === "paid") paid += t;
    else drafts += 1;
  }
  return { pend, paid, drafts };
}

const STATUS_LABEL = { draft: "پیش‌نویس", sent: "ارسال‌شده", paid: "پرداخت‌شده" };

function rowHtml(i) {
  const { companies, settings } = store.state;
  const d = dueOf(i);
  return `<button class="row-card" data-act="open" data-id="${escAttr(i.id)}">
    <div class="row-top">
      <div style="min-width:0">
        <p class="row-title">${escAttr(toFa(invTitle(i, companies)))}</p>
        <p class="row-meta">شماره ${toFa(i.no)} · ${toFa(i.date)}</p>
      </div>
      <span class="pill pill--${i.status || "draft"}">${STATUS_LABEL[i.status || "draft"]}</span>
    </div>
    <div class="row-bottom">
      <p class="amount">${money(totals(i).total, settings.sep)}<small>${i.unit || settings.unit}</small></p>
      <span class="row-end">
        ${
          d === null
            ? ""
            : `<span class="pill ${d < 0 ? "pill--late" : "pill--soon"}">${
                d < 0 ? `${toFa(-d)} روز معوق` : d === 0 ? "سررسید امروز" : `${toFa(d)} روز`
              }</span>`
        }
        <span class="chev">${icon("chevron-left")}</span>
      </span>
    </div>
  </button>`;
}

function resultsHtml() {
  const rows = rowsOf();
  const { invoices } = store.state;

  if (!invoices.length) {
    return `<div class="empty">
      <div class="empty-icon">${icon("invoices")}</div>
      <h2 class="empty-title">هنوز صورت‌حسابی نیست</h2>
      <p class="empty-text">برای هر شرکت حمل یک صورت‌حساب جدا صادر می‌شود. می‌توانید با یک نمونهٔ آماده شروع کنید.</p>
      <div class="empty-actions">
        <button class="btn btn-primary" data-act="new">${icon("plus")} صدور صورت‌حساب</button>
        <button class="btn" data-act="sample">افزودن نمونه</button>
      </div>
    </div>`;
  }

  if (!rows.length) {
    return `<p class="muted tiny" style="text-align:center;padding:28px 0">موردی با این فیلتر پیدا نشد.</p>`;
  }

  if (local.sort !== "date") {
    return `<div class="rows">${rows.map(rowHtml).join("")}</div>`;
  }

  const groups = [];
  for (const i of rows) {
    const key = String(i.date || "").slice(0, 7);
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) {
      g = { key, items: [] };
      groups.push(g);
    }
    g.items.push(i);
  }

  return groups
    .map(
      (g) => `<div class="month-group">
        <div class="month-head"><p>${jMonthTitle(g.key)}</p><span>${toFa(g.items.length)} فاکتور</span></div>
        <div class="rows">${g.items.map(rowHtml).join("")}</div>
      </div>`,
    )
    .join("");
}

function chipsHtml() {
  const { invoices } = store.state;
  const n = { "": invoices.length, draft: 0, sent: 0, paid: 0 };
  for (const i of invoices) n[i.status || "draft"] = (n[i.status || "draft"] || 0) + 1;
  const items = [
    ["", "همه"],
    ["draft", "پیش‌نویس"],
    ["sent", "ارسال‌شده"],
    ["paid", "پرداخت‌شده"],
  ];
  return items
    .map(
      ([id, label]) =>
        `<button type="button" class="chip" data-act="st" data-value="${id}" aria-pressed="${local.st === id}">${label}${
          n[id] ? `<span class="chip-n">${toFa(n[id])}</span>` : ""
        }</button>`,
    )
    .join("");
}

function listHtml() {
  const { companies, settings } = store.state;
  const s = summary();
  return `<div class="stack">
    <section class="hero">
      <div class="hero-head">
        <div style="min-width:0">
          <p class="hero-label">در انتظار پرداخت</p>
          <p class="hero-value">${money(s.pend, settings.sep)}<span>${escAttr(settings.unit)}</span></p>
          <p class="hero-unit">جمع صورت‌حساب‌های ارسال‌شده</p>
        </div>
        <span class="hero-badge">${icon("wallet")}</span>
      </div>
      <div class="hero-foot">
        <div class="hero-cell"><p>پرداخت‌شده</p><b title="${money(s.paid, settings.sep)}">${
          s.paid ? shortMoney(s.paid) : "—"
        }</b></div>
        <div class="hero-cell"><p>پیش‌نویس</p><b>${s.drafts ? toFa(s.drafts) : "—"}</b></div>
        <div class="hero-cell"><p>کل فاکتورها</p><b>${store.state.invoices.length ? toFa(store.state.invoices.length) : "—"}</b></div>
      </div>
    </section>

    <div class="search">
      ${icon("search")}
      <input type="search" id="inv-q" placeholder="شماره، شرکت، صاحب کالا، پروانه" value="${escAttr(local.q)}" aria-label="جستجو" />
    </div>

    <div class="chips" id="inv-chips">${chipsHtml()}</div>

    <div class="toolbar">
      ${
        companies.length > 1
          ? `<select class="select" id="inv-co" aria-label="شرکت">
              <option value="">همهٔ شرکت‌ها</option>
              ${companies
                .map(
                  (c) =>
                    `<option value="${escAttr(c.id)}"${local.co === c.id ? " selected" : ""}>${escAttr(c.name)}</option>`,
                )
                .join("")}
            </select>`
          : ""
      }
      <select class="select" id="inv-sort" aria-label="ترتیب">
        <option value="date"${local.sort === "date" ? " selected" : ""}>جدیدترین</option>
        <option value="amount"${local.sort === "amount" ? " selected" : ""}>بیشترین مبلغ</option>
        <option value="company"${local.sort === "company" ? " selected" : ""}>نام شرکت</option>
      </select>
    </div>

    <div id="inv-results">${resultsHtml()}</div>
  </div>`;
}

function paint() {
  const chips = document.getElementById("inv-chips");
  const res = document.getElementById("inv-results");
  if (chips) chips.innerHTML = chipsHtml();
  if (res) res.innerHTML = resultsHtml();
}

function mountList(root) {
  const q = root.querySelector("#inv-q");
  if (q) {
    q.addEventListener("input", () => {
      local.q = q.value;
      paint();
    });
  }
  const co = root.querySelector("#inv-co");
  if (co) {
    co.addEventListener("change", () => {
      local.co = co.value;
      paint();
    });
  }
  const sort = root.querySelector("#inv-sort");
  if (sort) {
    sort.addEventListener("change", () => {
      local.sort = sort.value;
      paint();
    });
  }
}

/* ======================= DETAIL ======================= */

function detailHtml() {
  const inv = store.state.invoices.find((i) => i.id === store.state.detailId);
  if (!inv) {
    return `<div class="empty">
      <div class="empty-icon">${icon("alert")}</div>
      <h2 class="empty-title">صورت‌حساب پیدا نشد</h2>
      <p class="empty-text">شاید حذف شده باشد.</p>
      <div class="empty-actions"><button class="btn btn-primary" data-act="back">بازگشت به فهرست</button></div>
    </div>`;
  }
  const { settings, companies } = store.state;
  const t = totals(inv);
  const c = companies.find((x) => x.id === inv.clientId);
  const accounts = accsOf(inv, settings);

  return `<div class="stack">
    <div style="display:flex;align-items:center;gap:8px">
      <button class="icon-btn" data-act="back" aria-label="بازگشت">${icon("chevron-right")}</button>
      <h1 class="row-title" style="flex:1;margin:0">${escAttr(toFa(invTitle(inv, companies)))}</h1>
      <button class="icon-btn" data-act="edit" data-id="${escAttr(inv.id)}" aria-label="ویرایش">${icon("pencil")}</button>
    </div>

    ${dueBanner(inv)}

    <div class="card card-pad stack-sm">
      <div class="seg" role="group" aria-label="وضعیت">
        ${["draft", "sent", "paid"]
          .map(
            (k) =>
              `<button class="seg-btn" data-act="status" data-value="${k}" aria-pressed="${
                (inv.status || "draft") === k
              }">${STATUS_LABEL[k]}</button>`,
          )
          .join("")}
      </div>
      <div class="seg" role="group" aria-label="جهت صفحه">
        <button class="seg-btn" data-act="orient" data-value="portrait" aria-pressed="${
          inv.orientation !== "landscape"
        }">عمودی</button>
        <button class="seg-btn" data-act="orient" data-value="landscape" aria-pressed="${
          inv.orientation === "landscape"
        }">افقی</button>
      </div>
    </div>

    <div class="card card-pad stack-sm">
      <dl class="kv">
        <div><dt>شرکت</dt><dd>${escAttr(c ? coName(inv, companies) : inv.clientName || "—")}</dd></div>
        <div><dt>تاریخ</dt><dd class="tnum">${toFa(inv.date)}</dd></div>
        <div><dt>ردیف‌ها</dt><dd>${toFa((inv.items || []).length)}</dd></div>
        ${inv.dueDate ? `<div><dt>مهلت پرداخت</dt><dd class="tnum">${toFa(inv.dueDate)}</dd></div>` : ""}
        ${accounts.length ? `<div><dt>کارت</dt><dd>${escAttr(accounts.map(accName).join(" ، "))}</dd></div>` : ""}
      </dl>
      <div class="total-box">
        <div class="t-line"><span>مبلغ قابل پرداخت</span><b>${money(t.total, settings.sep)} ${inv.unit}</b></div>
        <p>${money(t.sub, settings.sep)}${
          t.disc ? ` − تخفیف ${money(t.disc, settings.sep)}` : ""
        }${t.vat ? ` + مالیات ${money(t.vat, settings.sep)}` : ""}</p>
      </div>
      ${
        inv.status === "paid"
          ? ""
          : `<button class="btn btn-soft btn-block" data-act="pay">${icon("check-circle")} ثبت پرداخت</button>`
      }
    </div>

    <div class="card card-pad stack-sm">
      <div class="card-head" style="padding:0">
        <h2 style="flex:1">پیش‌نمایش</h2>
        <button class="btn btn-sm" data-act="zoom">${icon("eye")} بزرگ</button>
      </div>
      <div class="pv" id="detail-pv"></div>
    </div>

    <div class="btn-grid">
      <button class="btn btn-primary" data-act="pdf">${icon("download")} ارسال PDF</button>
      <button class="btn" data-act="print">${icon("printer")} چاپ</button>
      <button class="btn" data-act="png">${icon("image")} تصویر</button>
      <button class="btn" data-act="share">${icon("share")} اشتراک متن</button>
      <button class="btn btn-block" data-act="more" data-id="${escAttr(inv.id)}">${icon("more")} ابزارهای بیشتر</button>
    </div>

    <p class="muted tiny" style="text-align:center;margin:0 0 8px">
      «ارسال PDF» فایل را می‌سازد و صفحهٔ اشتراک‌گذاری را باز می‌کند تا مستقیم در واتساپ یا تلگرام بفرستید.
    </p>
  </div>`;
}

function openMore(inv) {
  openSheet({
    title: "ابزارهای صورت‌حساب",
    body: `<div class="sheet-actions">
      <button type="button" class="btn btn-block" data-x="copy">${icon("copy")} کپی متن صورت‌حساب</button>
      <button type="button" class="btn btn-block" data-x="wa">${icon("chat")} ارسال در واتساپ</button>
      <button type="button" class="btn btn-block" data-x="tg">${icon("send")} ارسال در تلگرام</button>
      <button type="button" class="btn btn-block" data-x="dup">${icon("layers")} تکثیر صورت‌حساب</button>
      <button type="button" class="btn btn-danger btn-block" data-x="del">${icon("trash")} حذف صورت‌حساب</button>
    </div>`,
    onMount: ({ body, close }) => {
      body.addEventListener("click", (e) => {
        const el = e.target.closest("[data-x]");
        if (!el) return;
        const k = el.dataset.x;
        close();
        if (k === "dup") {
          store.openCopy(inv.id);
          toast("نسخهٔ جدید ساخته شد.");
          return;
        }
        if (k === "del") {
          ACTIONS.del(null, inv.id);
          return;
        }
        ACTIONS[k]();
      });
    },
  });
}

function openZoom(inv) {
  const html = sheetHTML(inv, store.state.settings, store.state.companies);
  const land = inv.orientation === "landscape";
  openSheet({
    title: "پیش‌نمایش صورت‌حساب",
    body: `<div class="pv" id="zoom-pv" style="border-radius:12px"></div>`,
    footer: `<button class="btn btn-primary btn-block btn-lg" data-zoom-print>${icon(
      "printer",
    )} چاپ / ذخیرهٔ PDF</button>`,
    onMount: ({ body, footer }) => {
      mountPreview(body.querySelector("#zoom-pv"), html, land);
      footer.querySelector("[data-zoom-print]").addEventListener("click", () => {
        closeSheet();
        openPrintDoc(inv, store.state.settings, store.state.companies);
      });
    },
  });
}

function mountDetail(root) {
  const inv = store.state.invoices.find((i) => i.id === store.state.detailId);
  if (!inv) return;
  const pv = root.querySelector("#detail-pv");
  if (pv) mountPreview(pv, sheetHTML(inv, store.state.settings, store.state.companies), inv.orientation === "landscape");
}

/* ======================= ACTIONS ======================= */

let armDelete = null;

const ACTIONS = {
  open: (_el, id) => store.openDetail(id),
  back: () => store.go("list"),
  edit: (_el, id) => store.openEdit(id),
  new: () => {
    if (!store.state.companies.length) {
      store.openCompanyForm();
      toast("اول یک شرکت اضافه کنید.");
      return;
    }
    store.openNew();
  },
  sample: () => {
    store.addSample();
    toast("نمونه اضافه شد.");
  },
  st: (el) => {
    local.st = el.dataset.value || "";
    paint();
  },
  status: (el) => {
    const id = store.state.detailId;
    if (!id) return;
    store.setStatus(id, el.dataset.value);
  },
  orient: (el) => {
    const id = store.state.detailId;
    if (!id) return;
    store.setOrientation(id, el.dataset.value === "landscape" ? "landscape" : "portrait");
  },
  zoom: () => {
    const inv = store.state.invoices.find((i) => i.id === store.state.detailId);
    if (inv) openZoom(inv);
  },
  more: () => {
    const inv = store.state.invoices.find((i) => i.id === store.state.detailId);
    if (inv) openMore(inv);
  },
  pay: () => {
    const id = store.state.detailId;
    if (!id) return;
    store.setStatus(id, "paid");
    toast("به‌عنوان پرداخت‌شده ثبت شد.");
  },
  print: () => {
    const inv = store.state.invoices.find((i) => i.id === store.state.detailId);
    if (!inv) return;
    if (!openPrintDoc(inv, store.state.settings, store.state.companies)) toast("باز کردن چاپ ممکن نشد.", "bad");
  },
  pdf: async () => {
    const inv = store.state.invoices.find((i) => i.id === store.state.detailId);
    if (!inv) return;
    toast("در حال ساخت PDF…");
    try {
      const blob = await buildPdf(inv, store.state.settings, store.state.companies);
      const result = await saveFile(pdfName(inv, store.state.companies), blob);
      if (result !== "abort") toast("PDF آماده شد.");
    } catch {
      toast("ساخت PDF انجام نشد. از «چاپ» استفاده کنید.", "bad");
    }
  },
  png: async () => {
    const inv = store.state.invoices.find((i) => i.id === store.state.detailId);
    if (!inv) return;
    toast("در حال ساخت تصویر…");
    try {
      const cv = await buildCanvas(inv, store.state.settings, store.state.companies);
      const blob = await canvasToBlob(cv, "image/png");
      const result = await saveFile(`${slugTitle(inv, store.state.companies)}.png`, blob);
      if (result !== "abort") toast("تصویر آماده شد.");
    } catch {
      toast("ساخت تصویر انجام نشد. از «چاپ» استفاده کنید.", "bad");
    }
  },
  copy: async () => {
    const inv = store.state.invoices.find((i) => i.id === store.state.detailId);
    if (!inv) return;
    const ok = await copyText(invText(inv, store.state.settings, store.state.companies));
    toast(ok ? "متن کپی شد." : "کپی انجام نشد.", ok ? "" : "bad");
  },
  share: async () => {
    const inv = store.state.invoices.find((i) => i.id === store.state.detailId);
    if (!inv) return;
    const text = invText(inv, store.state.settings, store.state.companies);
    const ok = await shareText(text);
    if (!ok) {
      const copied = await copyText(text);
      toast(copied ? "متن کپی شد." : "اشتراک‌گذاری ممکن نشد.", copied ? "" : "bad");
    }
  },
  wa: () => {
    const inv = store.state.invoices.find((i) => i.id === store.state.detailId);
    if (!inv) return;
    window.open(waLink(inv, store.state.settings, store.state.companies), "_blank", "noopener,noreferrer");
  },
  tg: () => {
    const inv = store.state.invoices.find((i) => i.id === store.state.detailId);
    if (!inv) return;
    const text = invText(inv, store.state.settings, store.state.companies);
    window.open(`https://t.me/share/url?url=%20&text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  },
  dup: (_el, id) => {
    store.openCopy(id);
    toast("نسخهٔ جدید ساخته شد.");
  },
  del: (_el, id) => {
    if (armDelete !== id) {
      armDelete = id;
      toast("برای حذف دوباره بزنید.");
      setTimeout(() => {
        if (armDelete === id) armDelete = null;
      }, 4000);
      return;
    }
    armDelete = null;
    const removed = store.deleteInvoice(id);
    if (removed) {
      toast("صورت‌حساب حذف شد.", "", {
        label: "بازگردانی",
        fn: () => store.restoreInvoice(removed),
      });
    } else {
      toast("صورت‌حساب حذف شد.");
    }
  },
};

export function html() {
  return store.state.view === "detail" ? detailHtml() : listHtml();
}

export function mount(root) {
  if (store.state.view === "detail") mountDetail(root);
  else mountList(root);
  root.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const fn = ACTIONS[el.dataset.act];
    if (!fn) return;
    e.preventDefault();
    fn(el, el.dataset.id);
  });
}
