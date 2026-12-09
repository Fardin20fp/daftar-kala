/* دفتر ورود کالا. */
import {
  UNITS,
  dayTitle,
  daysAgo,
  esc,
  isJDate,
  jAddDays,
  jToday,
  norm,
  normDate,
  num,
  toEn,
  toFa,
  blankGoods,
} from "../model.js";
import * as store from "../store.js";
import { icon, toast, openSheet, saveFile, plateParts } from "../ui.js";

const local = { q: "", range: "", from: "", to: "", form: null };
const picked = new Set();

function plateHtml(plate) {
  const parts = plateParts(plate);
  if (!parts.length) return `<span class="muted tiny">—</span>`;
  return `<div style="display:flex;flex-wrap:wrap;gap:6px">${parts
    .map((one) => {
      const s = toEn(one)
        .replace(/ايران|ایران|iran|ir/gi, " - ")
        .replace(/\s+/g, " ")
        .trim();
      const m = s.match(/^(\d{2})\s*([^\d\s\-/])\s*(\d{3})\s*[-\s/|]*\s*(\d{2})$/);
      if (m) {
        return `<span class="plate"><span class="st"></span><span class="mn"><span>${toFa(m[1])}</span><span>${esc(
          m[2],
        )}</span><span>${toFa(m[3])}</span></span><span class="rg"><small>ایران</small>${toFa(
          m[4],
        )}</span></span>`;
      }
      return `<span class="plate"><span class="st"></span><span class="mn">${esc(toFa(one))}</span></span>`;
    })
    .join("")}</div>`;
}

function bounds() {
  const today = jToday();
  if (local.range === "today") return { from: today, to: today };
  if (local.range === "7") return { from: daysAgo(6), to: today };
  if (local.range === "30") return { from: daysAgo(29), to: today };
  if (local.range === "custom") return { from: normDate(local.from), to: normDate(local.to) };
  return { from: "", to: "" };
}

function rowsOf() {
  const b = bounds();
  const query = norm(local.q);
  return store.state.goods
    .filter((e) => {
      if (b.from && e.date < b.from) return false;
      if (b.to && local.range !== "" && e.date > b.to) return false;
      if (!query) return true;
      return norm([e.permit, e.company, e.owner, e.plate, e.type, e.note, e.date, dayTitle(e.date)].join(" ")).includes(
        query,
      );
    })
    .sort((a, b2) => (a.date < b2.date ? 1 : a.date > b2.date ? -1 : String(b2.created).localeCompare(String(a.created))));
}

function chipsHtml() {
  const items = [
    ["", "همه"],
    ["today", "امروز"],
    ["7", "۷ روز"],
    ["30", "۳۰ روز"],
    ["custom", "بازه"],
  ];
  return items
    .map(
      ([id, label]) =>
        `<button type="button" class="chip" data-act="range" data-value="${id}" aria-pressed="${local.range === id}">${label}</button>`,
    )
    .join("");
}

function entryCard(e) {
  const on = picked.has(e.id);
  return `<article class="row-card" style="cursor:default">
    <label class="check" style="min-height:0">
      <input type="checkbox" data-pick="${esc(e.id)}" ${on ? "checked" : ""} />
      <span class="tiny ${on ? "" : "muted"}">${on ? "انتخاب شد" : "انتخاب برای صورت‌حساب"}</span>
    </label>
    <dl class="kv">
      ${e.permit ? `<div><dt>پروانه</dt><dd class="tnum">${toFa(e.permit)}</dd></div>` : ""}
      ${e.owner ? `<div><dt>صاحب کالا</dt><dd>${esc(e.owner)}</dd></div>` : ""}
      ${e.company ? `<div><dt>شرکت حمل</dt><dd>${esc(e.company)}</dd></div>` : ""}
      ${e.type ? `<div><dt>نوع کالا</dt><dd>${esc(e.type)}</dd></div>` : ""}
      ${e.qty ? `<div><dt>تعداد</dt><dd>${toFa(e.qty)} ${esc(e.unit || "بسته")}</dd></div>` : ""}
      ${e.trucks ? `<div><dt>کامیون</dt><dd>${toFa(e.trucks)}</dd></div>` : ""}
      ${e.note ? `<div><dt>توضیح</dt><dd>${esc(e.note)}</dd></div>` : ""}
    </dl>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
      ${plateHtml(e.plate)}
      <span style="display:flex;gap:6px">
        <button class="btn btn-sm" data-act="editEntry" data-id="${esc(e.id)}">ویرایش</button>
        <button class="btn btn-sm btn-danger" data-act="delEntry" data-id="${esc(e.id)}">حذف</button>
      </span>
    </div>
  </article>`;
}

function listHtml() {
  const rows = rowsOf();
  const all = store.state.goods;

  if (!all.length) {
    return `<div class="empty">
      <div class="empty-icon">${icon("box")}</div>
      <h2 class="empty-title">دفتر خالی است</h2>
      <p class="empty-text">اولین ورود کالا را ثبت کنید؛ پروانه، پلاک و صاحب کالا همین‌جا می‌ماند.</p>
      <div class="empty-actions"><button class="btn btn-primary" data-act="addEntry">ثبت اولین ورود</button></div>
    </div>`;
  }
  if (!rows.length) {
    return `<p class="muted tiny" style="text-align:center;padding:26px 0">موردی پیدا نشد.</p>`;
  }

  const groups = [];
  for (const e of rows) {
    const last = groups[groups.length - 1];
    if (!last || last.date !== e.date) groups.push({ date: e.date, items: [e] });
    else last.items.push(e);
  }

  return groups
    .map(
      (g) => `<div class="stack-sm">
        <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:0 2px">
          <p style="margin:0;font-size:13.5px;font-weight:700">${dayTitle(g.date)}</p>
          <p class="muted tiny" style="margin:0">${toFa(g.items.length)} ورود</p>
        </div>
        ${g.items.map(entryCard).join("")}
      </div>`,
    )
    .join("");
}

function sumHtml() {
  const rows = rowsOf();
  if (!rows.length) return "";
  const trucks = rows.reduce((s, e) => s + num(e.trucks), 0);
  const qty = rows.reduce((s, e) => s + num(e.qty), 0);
  return `<b>${toFa(rows.length)}</b> ورود · <b>${toFa(trucks)}</b> کامیون · <b>${toFa(qty)}</b> کالا`;
}

function selbarHtml() {
  if (!picked.size) return "";
  return `<div class="selbar"><div class="selbar-inner">
    <p>${toFa(picked.size)} انتخاب</p>
    <button class="btn btn-sm" data-act="clearPick">پاک</button>
    <button class="btn btn-sm btn-primary" data-act="toInvoice">صدور صورت‌حساب</button>
  </div></div>`;
}

function paint() {
  const list = document.getElementById("goods-list");
  const chips = document.getElementById("goods-chips");
  const sum = document.getElementById("goods-sum");
  const sel = document.getElementById("selbar");
  if (list) list.innerHTML = listHtml();
  if (chips) chips.innerHTML = chipsHtml();
  if (sum) sum.innerHTML = sumHtml();
  if (sel) sel.innerHTML = selbarHtml();
}

export function html() {
  const count = store.state.goods.length;
  return `<div class="stack">
    <div style="display:flex;align-items:center;gap:8px">
      <div style="flex:1;min-width:0">
        <h1 class="row-title" style="margin:0">دفتر ورود کالا</h1>
        <p class="row-meta" style="margin:0">${toFa(count)} ورود ثبت‌شده</p>
      </div>
      <button class="icon-btn" data-act="menu" aria-label="بیشتر">${icon("more")}</button>
      <button class="btn btn-primary" data-act="addEntry">${icon("plus")} ثبت</button>
    </div>

    <div class="search">
      ${icon("search")}
      <input type="search" id="goods-q" placeholder="پروانه، پلاک، کالا یا تاریخ" value="${esc(local.q)}" aria-label="جستجو" />
    </div>

    <div class="chips" id="goods-chips">${chipsHtml()}</div>

    ${
      local.range === "custom"
        ? `<div class="grid2">
            <div class="field"><span>از تاریخ</span>
              <input class="input" dir="ltr" inputmode="numeric" placeholder="1405/08/01" data-range="from" value="${esc(
                local.from,
              )}" /></div>
            <div class="field"><span>تا تاریخ</span>
              <input class="input" dir="ltr" inputmode="numeric" placeholder="1405/08/30" data-range="to" value="${esc(
                local.to,
              )}" /></div>
          </div>`
        : ""
    }

    <p class="muted tiny" id="goods-sum" style="margin:0">${sumHtml()}</p>

    <div class="stack" id="goods-list">${listHtml()}</div>

    <div id="selbar">${selbarHtml()}</div>
  </div>`;
}

/* ---------------- entry sheet ---------------- */

function openEntrySheet(entry) {
  const isNew = !entry.id;
  const base = entry.id ? entry : blankGoods();
  const companies = [...new Set(store.state.goods.map((e) => e.company).filter(Boolean))];
  const owners = [...new Set(store.state.goods.map((e) => e.owner).filter(Boolean))];
  const types = [...new Set(store.state.goods.map((e) => e.type).filter(Boolean))];

  const api = openSheet({
    title: isNew ? "ثبت ورود جدید" : "ویرایش ورود",
    body: `<div class="stack-sm">
      <div class="field"><span>شماره پروانه ترانزیت</span>
        <input class="input" id="g-permit" dir="ltr" value="${esc(base.permit)}" placeholder="50100-21619342" /></div>
      <div class="field"><span>پلاک کامیون</span>
        <input class="input" id="g-plate" value="${esc(base.plate)}" placeholder="۴۶ ع ۱۲۲ ایران ۵۳" /></div>
      <div class="grid2">
        <div class="field"><span>تعداد کالا</span>
          <input class="input" id="g-qty" dir="ltr" inputmode="numeric" value="${esc(toFa(base.qty))}" /></div>
        <div class="field"><span>واحد</span>
          <select class="select" id="g-unit">
            ${UNITS.map((u) => `<option value="${esc(u)}"${base.unit === u ? " selected" : ""}>${esc(u)}</option>`).join("")}
          </select></div>
      </div>
      <div class="field"><span>نوع کالا</span>
        <input class="input" id="g-type" list="g-types" value="${esc(base.type)}" />
        <datalist id="g-types">${types.map((v) => `<option value="${esc(v)}"></option>`).join("")}</datalist></div>
      <div class="field"><span>شرکت حمل</span>
        <input class="input" id="g-company" list="g-companies" value="${esc(base.company)}" />
        <datalist id="g-companies">${companies.map((v) => `<option value="${esc(v)}"></option>`).join("")}</datalist></div>
      <div class="field"><span>صاحب کالا</span>
        <input class="input" id="g-owner" list="g-owners" value="${esc(base.owner)}" />
        <datalist id="g-owners">${owners.map((v) => `<option value="${esc(v)}"></option>`).join("")}</datalist></div>
      <div class="field"><span>تاریخ ورود</span>
        <input class="input" id="g-date" dir="ltr" inputmode="numeric" value="${esc(toFa(base.date))}" />
        <div class="chips" id="g-dates">
          <button type="button" class="chip" data-day="0">امروز</button>
          <button type="button" class="chip" data-day="-1">دیروز</button>
          <button type="button" class="chip" data-day="1">فردا</button>
        </div>
      </div>
      <div class="field"><span>تعداد کامیون</span>
        <input class="input" id="g-trucks" dir="ltr" inputmode="numeric" value="${esc(toFa(base.trucks))}" /></div>
      <div class="field"><span>توضیحات</span>
        <input class="input" id="g-note" value="${esc(base.note)}" /></div>
    </div>`,
    footer: `<button class="btn btn-primary btn-block btn-lg" id="g-save">${
      isNew ? "ثبت ورود" : "ذخیره تغییرات"
    }</button>`,
    onMount: ({ body, footer, close }) => {
      body.querySelector("#g-dates").addEventListener("click", (e) => {
        const chip = e.target.closest("[data-day]");
        if (!chip) return;
        body.querySelector("#g-date").value = toFa(jAddDays(jToday(), Number(chip.dataset.day)));
      });
      footer.querySelector("#g-save").addEventListener("click", () => {
        const val = (id) => body.querySelector(id).value.trim();
        const permit = val("#g-permit");
        const plate = val("#g-plate");
        const owner = val("#g-owner");
        if (!permit && !plate && !owner) {
          toast("حداقل پروانه، پلاک یا صاحب کالا را وارد کنید.", "bad");
          return;
        }
        const date = normDate(toEn(val("#g-date")) || jToday());
        if (!isJDate(date)) {
          toast("تاریخ شمسی را به شکل ۱۴۰۵/۰۸/۱۹ وارد کنید.", "bad");
          return;
        }
        store.saveGoodsEntry({
          ...base,
          id: base.id || Date.now() + Math.random().toString(36).slice(2, 6),
          created: base.created || new Date().toISOString(),
          date,
          permit,
          plate,
          owner,
          company: val("#g-company"),
          type: val("#g-type"),
          note: val("#g-note"),
          qty: val("#g-qty"),
          trucks: val("#g-trucks"),
          unit: body.querySelector("#g-unit").value,
        });
        close();
        toast(isNew ? "ورود ثبت شد." : "تغییرات ذخیره شد.");
        paint();
      });
    },
  });
  return api;
}

/** باز کردن فرم ثبت ورود از بیرون این صفحه (میان‌بر خانه). */
export function openNewEntry() {
  openEntrySheet(blankGoods());
}

function pickFile(accept) {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.style.display = "none";
    document.body.appendChild(input);
    input.addEventListener("change", () => {
      const file = input.files?.[0] || null;
      input.remove();
      resolve(file);
    });
    input.click();
  });
}

function exportCsv() {
  const rows = rowsOf();
  const head = [
    "تاریخ",
    "پروانه ترانزیت",
    "شرکت حمل و نقل",
    "صاحب کالا",
    "پلاک کامیون",
    "تعداد کامیون",
    "تعداد کالا",
    "واحد",
    "نوع کالا",
    "توضیحات",
  ];
  const body = rows.map((e) => [
    toFa(e.date),
    e.permit,
    e.company,
    e.owner,
    e.plate,
    e.trucks,
    e.qty,
    e.qty ? e.unit : "",
    e.type,
    e.note,
  ]);
  const csv =
    "\ufeff" +
    [head, ...body].map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  void saveFile(`kala-vorodi-${jToday()}.csv`, new Blob([csv], { type: "text/csv;charset=utf-8" }));
  toast("فایل CSV آماده شد.");
}

function openMenu() {
  openSheet({
    title: "ابزارها",
    body: `<div class="stack-sm">
      <button class="btn btn-block" data-m="csv">${icon("download")} خروجی اکسل (CSV)</button>
      <button class="btn btn-block" data-m="backup">${icon("download")} پشتیبان دفتر کالا</button>
      <button class="btn btn-block" data-m="restore">${icon("upload")} بازیابی از پشتیبان</button>
    </div>`,
    onMount: ({ body, close }) => {
      body.addEventListener("click", async (e) => {
        const el = e.target.closest("[data-m]");
        if (!el) return;
        const m = el.dataset.m;
        close();
        if (m === "csv") exportCsv();
        if (m === "backup") {
          await saveFile(`backup-kala-${jToday()}.json`, JSON.stringify(store.state.goods, null, 1));
        }
        if (m === "restore") {
          const file = await pickFile("application/json,.json");
          if (!file) return;
          try {
            toast(store.restoreGoods(await file.text()));
          } catch {
            toast("فایل پشتیبان معتبر نیست.", "bad");
          }
        }
      });
    },
  });
}

/* ---------------- actions ---------------- */

const ACTIONS = {
  addEntry: () => openEntrySheet(blankGoods()),
  editEntry: (_el, id) => {
    const e = store.state.goods.find((x) => x.id === id);
    if (e) openEntrySheet(e);
  },
  delEntry: (_el, id) => {
    const marker = `del:${id}`;
    if (ACTIONS._arm !== marker) {
      ACTIONS._arm = marker;
      toast("برای حذف دوباره بزنید.");
      setTimeout(() => {
        if (ACTIONS._arm === marker) ACTIONS._arm = null;
      }, 4000);
      return;
    }
    ACTIONS._arm = null;
    const removed = store.deleteGoods(id);
    picked.delete(id);
    paint();
    if (removed && removed.id) {
      toast("ورود حذف شد.", "", {
        label: "بازگردانی",
        fn: () => {
          store.restoreGoodsEntry(removed);
          paint();
        },
      });
    } else {
      toast("حذف شد.");
    }
  },
  range: (el) => {
    local.range = el.dataset.value || "";
    store.refresh();
  },
  menu: () => openMenu(),
  clearPick: () => {
    picked.clear();
    paint();
  },
  toInvoice: () => {
    const rows = store.state.goods.filter((e) => picked.has(e.id));
    if (store.sendGoodsToInvoice(rows)) {
      picked.clear();
    }
  },
};

export function mount(root) {
  const q = root.querySelector("#goods-q");
  if (q) {
    q.addEventListener("input", () => {
      local.q = q.value;
      paint();
    });
  }
  root.querySelectorAll("[data-range]").forEach((el) => {
    el.addEventListener("input", () => {
      if (el.dataset.range === "from") local.from = el.value;
      else local.to = el.value;
      const list = document.getElementById("goods-list");
      const sum = document.getElementById("goods-sum");
      if (list) list.innerHTML = listHtml();
      if (sum) sum.innerHTML = sumHtml();
    });
  });
  root.addEventListener("change", (e) => {
    const el = e.target;
    if (!el.matches("[data-pick]")) return;
    if (el.checked) picked.add(el.dataset.pick);
    else picked.delete(el.dataset.pick);
    paint();
  });
  root.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const fn = ACTIONS[el.dataset.act];
    if (!fn) return;
    e.preventDefault();
    fn(el, el.dataset.id);
  });
}
