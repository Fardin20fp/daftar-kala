/* ویرایشگر صورت‌حساب با پیش‌نمایش زنده. */
import {
  autoTitle,
  blankItem,
  defAccIds,
  isJDate,
  isNiko,
  jToday,
  lineOf,
  money,
  normDate,
  num,
  presetList,
  qtyBlank,
  toEn,
  toFa,
  totals,
  words,
  accName,
  esc,
} from "../model.js";
import { sheetHTML } from "../sheet.js";
import { buildPdf, openPrintDoc, pdfName } from "../pdf.js";
import { pickDate } from "../datepicker.js";
import * as store from "../store.js";
import { icon, toast, mountPreview, saveFile } from "../ui.js";

let draft = null;
let source = null;
let pane = "form";

function settings() {
  return store.state.settings;
}

function syncDraft() {
  const ed = store.state.editor;
  if (!ed) return false;
  if (ed !== source) {
    source = ed;
    draft = JSON.parse(JSON.stringify(ed));
    pane = store.state.pane || "form";
  }
  if (!draft.items || !draft.items.length) draft.items = [blankItem(settings())];
  return true;
}

function itemCard(it, k, niko) {
  const presets = presetList(settings());
  const sid = esc(it.id);
  return `<div class="item">
    <div class="item-head">
      <b>ردیف ${toFa(k + 1)}</b>
      <div style="display:flex;gap:6px">
        <button type="button" class="btn btn-sm" data-act="dupItem" data-id="${sid}">تکرار</button>
        ${
          draft.items.length > 1
            ? `<button type="button" class="btn btn-sm btn-danger" data-act="delItem" data-id="${sid}">حذف</button>`
            : ""
        }
      </div>
    </div>
    ${
      presets.length
        ? `<select class="select" data-preset="${sid}">
            <option value="">شرح آماده…</option>
            ${presets.map((p) => `<option value="${esc(p)}"${it.desc === p ? " selected" : ""}>${esc(p)}</option>`).join("")}
          </select>`
        : ""
    }
    <div class="field">
      <span>شرح خدمات</span>
      <textarea class="textarea" rows="2" data-item="${sid}" data-k="desc">${esc(it.desc)}</textarea>
    </div>
    <div class="grid2">
      <div class="field">
        <span>شماره پروانه / کد</span>
        <textarea class="textarea" dir="ltr" rows="2" data-item="${sid}" data-k="ref">${esc(it.ref)}</textarea>
      </div>
      <div class="field">
        <span>صاحب کالا</span>
        <input class="input" data-item="${sid}" data-k="owner" value="${esc(it.owner)}" />
      </div>
    </div>
    ${
      niko
        ? `<div class="field"><span>شماره کامیون (نیکو بار آسیا)</span>
             <input class="input" data-item="${sid}" data-k="plate" value="${esc(it.plate || "")}" /></div>`
        : ""
    }
    <div class="grid2">
      <div class="field">
        <span>${esc(draft.qtyLabel || "تعداد")}</span>
        <input class="input" inputmode="numeric" dir="ltr" placeholder="—" data-item="${sid}" data-k="qty" value="${
          qtyBlank(it) ? "" : toFa(it.qty)
        }" />
      </div>
      <div class="field">
        <span>${esc(draft.priceLabel || "مبلغ واحد")}</span>
        <input class="input" inputmode="numeric" dir="ltr" data-item="${sid}" data-k="unit" data-money value="${
          num(it.unit) ? money(num(it.unit), settings().sep) : ""
        }" />
      </div>
    </div>
    <div class="item-foot"><span>جمع ردیف</span><b data-line="${sid}">${money(lineOf(it), settings().sep)}</b></div>
  </div>`;
}

function formHtml() {
  const companies = store.state.companies;
  const s = settings();
  const niko = isNiko(draft, companies);
  const t = totals(draft);
  const presets = presetList(s);

  return `<div class="stack">
    <div class="card card-pad stack-sm">
      <div class="field">
        <span>شرکت</span>
        <div style="display:flex;gap:8px">
          <select class="select" data-model="clientId" style="flex:1">
            <option value="">انتخاب شرکت</option>
            ${companies
              .map(
                (c) =>
                  `<option value="${esc(c.id)}"${draft.clientId === c.id ? " selected" : ""}>${esc(c.name)}</option>`,
              )
              .join("")}
          </select>
          <button type="button" class="icon-btn" data-act="newCompany" aria-label="شرکت جدید">${icon("plus")}</button>
        </div>
      </div>
      <div class="grid2">
        <div class="field">
          <span>شماره صورت‌حساب</span>
          <input class="input" dir="ltr" data-model="no" value="${esc(draft.no)}" />
        </div>
        <div class="field">
          <span>تاریخ</span>
          <div class="input-row">
            <input class="input" dir="ltr" inputmode="numeric" placeholder="1405/08/20" data-model="date" value="${esc(
              draft.date,
            )}" />
            <button type="button" class="icon-btn" data-act="pick" data-key="date" aria-label="تقویم">${icon(
              "calendar",
            )}</button>
          </div>
        </div>
      </div>
      <div class="field">
        <span>مهلت پرداخت (اختیاری)</span>
        <div class="input-row">
          <input class="input" dir="ltr" inputmode="numeric" placeholder="برای یادآوری سررسید" data-model="dueDate" value="${esc(
            draft.dueDate || "",
          )}" />
          <button type="button" class="icon-btn" data-act="pick" data-key="dueDate" aria-label="تقویم">${icon(
            "calendar",
          )}</button>
        </div>
      </div>
      <div class="field">
        <span>متن بالای جدول</span>
        <input class="input" data-model="subject" value="${esc(draft.subject)}" />
      </div>
      <div class="field">
        <span>قالب صفحه</span>
        <div class="seg">
          <button type="button" class="seg-btn" data-act="orient" data-value="portrait" aria-pressed="${
            draft.orientation !== "landscape"
          }">عمودی</button>
          <button type="button" class="seg-btn" data-act="orient" data-value="landscape" aria-pressed="${
            draft.orientation === "landscape"
          }">افقی</button>
        </div>
      </div>
    </div>

    <div class="card card-pad stack-sm">
      <div class="card-head" style="padding:0">
        <h2 style="flex:1">ردیف‌ها</h2>
        <span class="muted tiny">${toFa(draft.items.length)} ردیف</span>
      </div>
      ${draft.items.map((it, k) => itemCard(it, k, niko)).join("")}
      <button type="button" class="btn btn-soft btn-block" data-act="addItem">${icon("plus")} افزودن ردیف</button>
    </div>

    <div class="card card-pad stack-sm">
      <div class="grid2">
        <div class="field">
          <span>تخفیف (${esc(draft.unit)})</span>
          <input class="input" dir="ltr" inputmode="numeric" data-model="discount" data-money value="${
            num(draft.discount) ? money(num(draft.discount), s.sep) : ""
          }" />
        </div>
        <div class="field">
          <span>مالیات (درصد)</span>
          <input class="input" dir="ltr" inputmode="numeric" placeholder="۰" data-model="vatPct" value="${
            num(draft.vatPct) ? toFa(num(draft.vatPct)) : ""
          }" />
        </div>
      </div>
      <div class="total-box">
        <div class="t-line"><span>قابل پرداخت</span><b data-role="total">${money(t.total, s.sep)} ${esc(draft.unit)}</b></div>
        <p data-role="words">${words(t.total)} ${esc(draft.unit)}</p>
      </div>
      <div class="field">
        <span>توضیح پایین صورت‌حساب</span>
        <textarea class="textarea" rows="2" data-model="note">${esc(draft.note)}</textarea>
      </div>
    </div>

    <div class="card card-pad stack-sm">
      <div class="switch">
        <span>چاپ سربرگ</span>
        <input type="checkbox" data-model="letterhead" ${draft.letterhead !== false ? "checked" : ""} />
      </div>
      ${
        (s.accounts || []).length
          ? `<div class="stack-sm">
              <p class="muted tiny" style="margin:0">حساب‌هایی که چاپ می‌شوند</p>
              ${s.accounts
                .map(
                  (a) =>
                    `<label class="check"><input type="checkbox" data-acc="${esc(a.id)}" ${
                      (draft.accountIds || []).includes(a.id) ? "checked" : ""
                    } /><span>${esc(accName(a))}</span></label>`,
                )
                .join("")}
            </div>`
          : `<p class="muted tiny" style="margin:0">کارتی ثبت نشده. از تنظیمات اضافه کنید.</p>`
      }
      <div class="field">
        <span>امضا</span>
        <select class="select" data-model="sigId">
          <option value="">بدون امضا</option>
          ${s.signatures
            .map((g) => `<option value="${esc(g.id)}"${draft.sigId === g.id ? " selected" : ""}>${esc(g.name || "امضا")}</option>`)
            .join("")}
        </select>
      </div>
      <div class="grid2">
        <div class="field">
          <span>عنوان ستون تعداد</span>
          <input class="input" data-model="qtyLabel" value="${esc(draft.qtyLabel)}" />
        </div>
        <div class="field">
          <span>عنوان ستون مبلغ</span>
          <input class="input" data-model="priceLabel" value="${esc(draft.priceLabel)}" />
        </div>
      </div>
      <div class="field">
        <span>واحد پول</span>
        <select class="select" data-model="unit">
          <option value="ریال"${draft.unit === "ریال" ? " selected" : ""}>ریال</option>
          <option value="تومان"${draft.unit === "تومان" ? " selected" : ""}>تومان</option>
        </select>
      </div>
      <div class="field">
        <span>نام در فهرست و فایل</span>
        <input class="input" data-model="title" placeholder="${esc(autoTitle(draft, companies))}" value="${esc(
          draft.title || "",
        )}" />
      </div>
    </div>
  </div>`;
}

function previewHtml() {
  const s = settings();
  const t = totals(draft);
  return `<div class="stack">
    <div class="card card-pad stack-sm">
      <div class="total-box">
        <div class="t-line"><span>قابل پرداخت</span><b>${money(t.total, s.sep)} ${esc(draft.unit)}</b></div>
        <p>${words(t.total)} ${esc(draft.unit)}</p>
      </div>
      <div class="pv" id="edit-pv"></div>
      <div class="grid2">
        <button type="button" class="btn btn-primary" data-act="pdf">${icon("download")} PDF</button>
        <button type="button" class="btn" data-act="print">${icon("printer")} چاپ</button>
      </div>
    </div>
  </div>`;
}

export function html() {
  if (!syncDraft()) return "";
  const s = settings();
  const t = totals(draft);
  return `<div class="stack">
    <div style="display:flex;align-items:center;gap:8px">
      <button class="icon-btn" data-act="cancel" aria-label="انصراف">${icon("chevron-right")}</button>
      <h1 class="row-title" style="flex:1;margin:0">${
        store.state.invoices.some((i) => i.id === draft.id) ? "ویرایش صورت‌حساب" : "صورت‌حساب جدید"
      }</h1>
      <span class="pill pill--draft">${toFa(draft.no)}</span>
    </div>
    <div class="seg">
      <button type="button" class="seg-btn" data-act="pane" data-value="form" aria-pressed="${
        pane === "form"
      }">اطلاعات</button>
      <button type="button" class="seg-btn" data-act="pane" data-value="preview" aria-pressed="${
        pane === "preview"
      }">پیش‌نمایش</button>
    </div>
    ${pane === "form" ? formHtml() : previewHtml()}
    <p class="form-error" id="edit-error" hidden></p>
    <div style="height:76px"></div>
  </div>
  <div class="savebar">
    <div class="savebar-inner">
      <div class="savebar-sum">
        <span>جمع کل (${esc(draft.unit)})</span>
        <b data-role="savebar-total">${money(t.total, s.sep)}</b>
      </div>
      <div class="grid2">
        <button type="button" class="btn btn-primary btn-lg" data-act="save">${icon("check")} ذخیره</button>
        <button type="button" class="btn btn-lg" data-act="cancel">انصراف</button>
      </div>
    </div>
  </div>`;
}

/* ---------------- helpers ---------------- */

function syncFromDom() {
  const root = document.getElementById("view");
  if (!root || !draft) return;
  root.querySelectorAll("[data-model]").forEach((el) => {
    const k = el.dataset.model;
    if (el.type === "checkbox") draft[k] = el.checked;
    else draft[k] = el.value;
  });
  root.querySelectorAll("[data-item]").forEach((el) => {
    const it = draft.items.find((x) => x.id === el.dataset.item);
    if (!it) return;
    const k = el.dataset.k;
    if (k === "unit") it.unit = num(el.value);
    else if (k === "qty") it.qty = el.value.trim() === "" ? "" : num(el.value);
    else it[k] = el.value;
  });
  const accs = [];
  root.querySelectorAll("[data-acc]").forEach((el) => {
    if (el.checked) accs.push(el.dataset.acc);
  });
  draft.accountIds = accs;
}

function refreshTotals() {
  syncFromDom();
  const root = document.getElementById("view");
  if (!root) return;
  const t = totals(draft);
  const total = root.querySelector('[data-role="total"]');
  if (total) total.textContent = `${money(t.total, settings().sep)} ${draft.unit}`;
  const w = root.querySelector('[data-role="words"]');
  if (w) w.textContent = `${words(t.total)} ${draft.unit}`;
  /* جمع نوار پایین هم با همان تایپ‌ها تازه می‌شود، نه فقط جمع داخل فرم. */
  const bar = root.querySelector('[data-role="savebar-total"]');
  if (bar) bar.textContent = money(t.total, settings().sep);
  for (const it of draft.items) {
    const el = root.querySelector(`[data-line="${it.id}"]`);
    if (el) el.textContent = money(lineOf(it), settings().sep);
  }
}

function showError(message) {
  const el = document.getElementById("edit-error");
  if (!el) {
    toast(message, "bad");
    return;
  }
  el.textContent = message;
  el.hidden = false;
  el.scrollIntoView({ block: "center", behavior: "smooth" });
}

function validate() {
  if (!draft.clientId) return "شرکت را انتخاب کنید.";
  const date = normDate(draft.date);
  if (!isJDate(date)) return "تاریخ شمسی را به شکل ۱۴۰۵/۰۸/۲۰ بنویسید.";
  draft.date = date;
  const no = toEn(draft.no).trim();
  if (!no) return "شماره صورت‌حساب را وارد کنید.";
  if (store.state.invoices.some((i) => i.id !== draft.id && toEn(i.no).trim() === no)) {
    return "این شماره صورت‌حساب قبلاً استفاده شده است.";
  }
  draft.no = no;
  if (draft.dueDate) {
    const due = normDate(draft.dueDate);
    if (!isJDate(due)) return "مهلت پرداخت را مثل ۱۴۰۵/۰۹/۲۰ بنویسید یا خالی بگذارید.";
    draft.dueDate = due;
  } else {
    draft.dueDate = "";
  }
  if (!draft.items.some((x) => lineOf(x) > 0)) return "حداقل یک ردیف با مبلغ وارد کنید.";
  return "";
}

function save() {
  syncFromDom();
  const err = validate();
  if (err) {
    showError(err);
    return;
  }
  const payload = {
    ...draft,
    title: (draft.title || "").trim(),
    discount: num(draft.discount),
    vatPct: num(draft.vatPct),
    items: draft.items.map((x) => ({
      ...x,
      qty: qtyBlank(x) ? "" : num(x.qty) || 0,
      unit: num(x.unit) || 0,
    })),
  };
  if (store.saveInvoice(payload)) {
    source = null;
    draft = null;
    toast("صورت‌حساب ذخیره شد.");
  }
}

/* ---------------- actions ---------------- */

const ACTIONS = {
  cancel: () => {
    source = null;
    draft = null;
    store.cancelEditor();
  },
  pane: (el) => {
    syncFromDom();
    pane = el.dataset.value === "preview" ? "preview" : "form";
    store.refresh();
  },
  orient: (el) => {
    syncFromDom();
    draft.orientation = el.dataset.value === "landscape" ? "landscape" : "portrait";
    store.refresh();
  },
  pick: (el) => {
    syncFromDom();
    const key = el.dataset.key === "dueDate" ? "dueDate" : "date";
    pickDate(
      draft[key] || jToday(),
      (v) => {
        draft[key] = v;
        store.refresh();
      },
      {
        title: key === "dueDate" ? "مهلت پرداخت" : "تاریخ صورت‌حساب",
        clearable: key === "dueDate",
      },
    );
  },
  addItem: () => {
    syncFromDom();
    draft.items.push(blankItem(settings(), draft.items[draft.items.length - 1]));
    store.refresh();
  },
  dupItem: (_el, id) => {
    syncFromDom();
    const k = draft.items.findIndex((x) => x.id === id);
    if (k < 0) return;
    const copy = { ...draft.items[k], id: blankItem(settings()).id, ref: "" };
    draft.items.splice(k + 1, 0, copy);
    store.refresh();
  },
  delItem: (_el, id) => {
    syncFromDom();
    draft.items = draft.items.filter((x) => x.id !== id);
    if (!draft.items.length) draft.items = [blankItem(settings())];
    store.refresh();
  },
  newCompany: () => {
    syncFromDom();
    store.setEditor(draft);
    store.openCompanyForm(undefined, true);
  },
  print: () => {
    syncFromDom();
    if (!openPrintDoc(draft, settings(), store.state.companies)) toast("باز کردن چاپ ممکن نشد.", "bad");
  },
  pdf: async () => {
    syncFromDom();
    toast("در حال ساخت PDF…");
    try {
      const blob = await buildPdf(draft, settings(), store.state.companies);
      const result = await saveFile(pdfName(draft, store.state.companies), blob);
      if (result !== "abort") toast("PDF آماده شد.");
    } catch {
      toast("ساخت PDF انجام نشد. از «چاپ» استفاده کنید.", "bad");
    }
  },
  save: () => save(),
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

  root.addEventListener("input", (e) => {
    const t = e.target;
    if (t.matches("[data-item], [data-model]")) refreshTotals();
  });

  root.addEventListener("change", (e) => {
    const t = e.target;
    if (t.matches("[data-preset]")) {
      const id = t.dataset.preset;
      const it = draft.items.find((x) => x.id === id);
      if (it && t.value) {
        syncFromDom();
        it.desc = t.value;
        store.refresh();
      }
      return;
    }
    if (t.matches("[data-acc], [data-model]")) {
      if (t.dataset.model === "clientId") {
        syncFromDom();
        const c = store.state.companies.find((x) => x.id === t.value);
        draft.clientName = c?.name || "";
        draft.qtyLabel = c?.qtyLabel || draft.qtyLabel;
        draft.accountIds = defAccIds(settings(), c);
        store.refresh();
        return;
      }
      refreshTotals();
    }
  });

  root.addEventListener(
    "focus",
    (e) => {
      const t = e.target;
      if (t.matches("[data-money]")) t.value = num(t.value) ? String(num(t.value)) : "";
    },
    true,
  );

  root.addEventListener(
    "blur",
    (e) => {
      const t = e.target;
      if (t.matches("[data-money]")) {
        const n = num(t.value);
        t.value = n ? money(n, settings().sep) : "";
        refreshTotals();
      }
    },
    true,
  );

  const pv = root.querySelector("#edit-pv");
  if (pv) mountPreview(pv, sheetHTML(draft, settings(), store.state.companies), draft.orientation === "landscape");
}
