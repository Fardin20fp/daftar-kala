/* شرکت‌ها و تنظیمات. */
import { accName, blankCompany, esc, groupCard, jToday, money, num, toEn, toFa, totals, uid } from "../model.js";
import * as store from "../store.js";
import * as sync from "../sync.js";
import { icon, toast, saveFile, readSignature } from "../ui.js";

function syncKeyValue() {
  return sync.getKey();
}

const ACCENT_HEX = {
  teal: "#0f6e62",
  blue: "#1d4ed8",
  violet: "#6d28d9",
  amber: "#b45309",
  navy: "#123a5f",
};

const ACCENT_FA = {
  teal: "سبز",
  blue: "آبی",
  violet: "بنفش",
  amber: "نارنجی",
  navy: "سرمه‌ای",
};

/* ======================= شرکت‌ها ======================= */

let armDelete = null;

function companyFormHtml(co) {
  return `<div class="card card-pad stack-sm">
    <div class="card-head" style="padding:0"><h2>${co.id ? "ویرایش شرکت" : "شرکت جدید"}</h2></div>
    <div class="field"><span>نام شرکت</span><input class="input" data-c="name" value="${esc(co.name)}" /></div>
    <div class="grid2">
      <div class="field"><span>عنوان در نامه</span><input class="input" data-c="prefix" value="${esc(co.prefix)}" /></div>
      <div class="field"><span>عنوان ستون تعداد</span><input class="input" data-c="qtyLabel" value="${esc(co.qtyLabel)}" /></div>
    </div>
    <div class="grid2">
      <div class="field"><span>نام رابط</span><input class="input" data-c="contact" value="${esc(co.contact)}" /></div>
      <div class="field"><span>موبایل واتساپ</span>
        <input class="input" dir="ltr" inputmode="tel" data-c="phone" value="${esc(co.phone)}" placeholder="09123456789" /></div>
    </div>
    <div class="field"><span>کارت پیش‌فرض</span>
      <select class="select" data-c="accountId">
        <option value="">کارت اول تنظیمات</option>
        ${(store.state.settings.accounts || [])
          .map(
            (a) =>
              `<option value="${esc(a.id)}"${co.accountId === a.id ? " selected" : ""}>${esc(accName(a))}</option>`,
          )
          .join("")}
      </select>
    </div>
    <div class="field"><span>یادداشت</span><textarea class="textarea" rows="2" data-c="address">${esc(co.address)}</textarea></div>
    <p class="form-error" id="co-error" hidden></p>
    <div class="grid2">
      <button class="btn btn-primary" data-act="saveCompany">${icon("check")} ذخیره</button>
      <button class="btn" data-act="cancelCompany">انصراف</button>
    </div>
  </div>`;
}

function companiesHtml() {
  const { companies, invoices, settings, companyDraft } = store.state;
  return `<div class="stack">
    <div style="display:flex;align-items:center;gap:8px">
      <div style="flex:1">
        <h1 class="row-title" style="margin:0">شرکت‌ها</h1>
        <p class="row-meta" style="margin:0">${toFa(companies.length)} شرکت ثبت‌شده</p>
      </div>
      ${
        companyDraft
          ? ""
          : `<button class="btn btn-primary" data-act="newCompany">${icon("plus")} شرکت جدید</button>`
      }
    </div>

    ${companyDraft ? companyFormHtml(companyDraft) : ""}

    ${
      companies.length
        ? companies
            .map((c) => {
              const mine = invoices.filter((i) => i.clientId === c.id);
              const pend = mine.reduce((s, i) => s + (i.status === "sent" ? totals(i).total : 0), 0);
              return `<article class="card card-pad stack-sm">
                <button type="button" class="co-head" data-act="openCompany" data-id="${esc(c.id)}">
                  <div class="avatar">${esc(String(c.name).slice(0, 1))}</div>
                  <div style="flex:1;min-width:0">
                    <p style="margin:0;font-size:14.5px;font-weight:700">${esc(c.name)}</p>
                    <p class="muted tiny" style="margin:0">
                      ${toFa(mine.length)} صورت‌حساب${c.phone ? " · " + toFa(c.phone) : ""}
                    </p>
                  </div>
                  <span class="chev">${icon("chevron-left")}</span>
                </button>
                <p class="tiny" style="margin:0">
                  در انتظار پرداخت: <b class="tnum">${money(pend, settings.sep)}</b> ${esc(settings.unit)}
                </p>
                <div style="display:flex;gap:6px">
                  <button class="btn btn-sm btn-primary" style="flex:1" data-act="newInvoice" data-id="${esc(
                    c.id,
                  )}">صورت‌حساب</button>
                  <button class="btn btn-sm" data-act="editCompany" data-id="${esc(c.id)}">ویرایش</button>
                  <button class="btn btn-sm btn-danger" data-act="delCompany" data-id="${esc(c.id)}">${
                    armDelete === c.id ? "تأیید" : "حذف"
                  }</button>
                </div>
              </article>`;
            })
            .join("")
        : companyDraft
          ? ""
          : `<div class="empty">
              <div class="empty-icon">${icon("building")}</div>
              <h2 class="empty-title">شرکتی ثبت نشده</h2>
              <p class="empty-text">هر شرکت حمل را یک بار اضافه کنید تا صورت‌حساب‌هایش جدا بماند.</p>
              <div class="empty-actions"><button class="btn btn-primary" data-act="newCompany">افزودن شرکت</button></div>
            </div>`
    }
  </div>`;
}

function readCompanyForm() {
  const co = JSON.parse(JSON.stringify(store.state.companyDraft || blankCompany()));
  document.querySelectorAll("[data-c]").forEach((el) => {
    co[el.dataset.c] = el.value;
  });
  return co;
}

function saveCompanyFromForm() {
  const co = readCompanyForm();
  if (!co.name.trim()) {
    const err = document.getElementById("co-error");
    if (err) {
      err.textContent = "نام شرکت را وارد کنید.";
      err.hidden = false;
    }
    return;
  }
  store.saveCompany({ ...co, name: co.name.trim() });
  toast("شرکت ذخیره شد.");
}

/* ======================= تنظیمات ======================= */

let sDraft = null;
let sSource = null;

function ensureS() {
  const s = store.state.settings;
  if (s !== sSource || !sDraft) {
    sSource = s;
    sDraft = JSON.parse(JSON.stringify(s));
  }
  return sDraft;
}

function settingsHtml() {
  const s = ensureS();
  return `<div class="stack">
    <div style="display:flex;align-items:baseline;gap:8px">
      <h1 class="row-title" style="margin:0;flex:1">تنظیمات</h1>
      <button type="button" class="btn btn-sm btn-ghost" data-act="reloadApp">به‌روزرسانی</button>
    </div>

    <div class="card card-pad stack-sm">
      <div class="card-head" style="padding:0"><h2>سربرگ</h2></div>
      <div class="field"><span>نام شما</span><input class="input" data-s="issuer" value="${esc(s.issuer)}" /></div>
      <div class="field"><span>زیرعنوان</span><input class="input" data-s="tagline" value="${esc(s.tagline)}" /></div>
      <div class="grid2">
        <div class="field"><span>تلفن</span><input class="input" dir="ltr" data-s="phone" value="${esc(s.phone)}" /></div>
        <div class="field"><span>آدرس</span><input class="input" data-s="address" value="${esc(s.address)}" /></div>
      </div>
      <div class="switch">
        <span>چاپ سربرگ در صورت‌حساب</span>
        <input type="checkbox" data-s="lh" ${s.lh !== false ? "checked" : ""} />
      </div>
      <div class="field"><span>فضای خالی بالای صفحه (میلی‌متر)</span>
        <input class="input" dir="ltr" inputmode="numeric" data-s="lhMm" value="${esc(toFa(s.lhMm ?? 35))}" /></div>
    </div>

    <div class="card card-pad stack-sm">
      <div class="card-head" style="padding:0"><h2 style="flex:1">کارت‌ها</h2></div>
      <p class="muted tiny" style="margin:0">هنگام صدور انتخاب می‌کنید کدام کارت چاپ شود.</p>
      ${(s.accounts || [])
        .map(
          (a, i) => `<div class="item">
            <div class="item-head">
              <b>کارت ${toFa(i + 1)}${i === 0 ? " · پیش‌فرض" : ""}</b>
              <button class="btn btn-sm btn-danger" data-act="delAcc" data-id="${esc(a.id)}">حذف</button>
            </div>
            <div class="grid2">
              <div class="field"><span>بانک</span>
                <input class="input" data-acc-i="${i}" data-acc-k="bank" value="${esc(a.bank)}" /></div>
              <div class="field"><span>به نام</span>
                <input class="input" data-acc-i="${i}" data-acc-k="holder" value="${esc(a.holder)}" /></div>
            </div>
            <div class="field"><span>شماره کارت</span>
              <input class="input" dir="ltr" inputmode="numeric" data-acc-i="${i}" data-acc-k="card" value="${esc(
                groupCard(a.card),
              )}" /></div>
            <div class="field"><span>شبا</span>
              <input class="input" dir="ltr" data-acc-i="${i}" data-acc-k="sheba" value="${esc(a.sheba)}" /></div>
          </div>`,
        )
        .join("")}
      <button class="btn btn-soft btn-block" data-act="addAcc">${icon("plus")} افزودن کارت</button>
    </div>

    <div class="card card-pad stack-sm">
      <div class="card-head" style="padding:0"><h2>امضاها</h2></div>
      <p class="muted tiny" style="margin:0">زمینهٔ سفید عکس حذف می‌شود و امضا با رنگ خودش چاپ می‌شود.</p>
      ${(s.signatures || [])
        .map(
          (g, i) => `<div class="item">
            <div class="item-head">
              <b>امضا ${toFa(i + 1)}</b>
              <button class="btn btn-sm btn-danger" data-act="delSig" data-id="${esc(g.id)}">حذف</button>
            </div>
            <img class="sig-thumb" src="${g.img}" alt="" />
            <div class="field"><span>نام امضا</span>
              <input class="input" data-sig-i="${i}" value="${esc(g.name)}" /></div>
          </div>`,
        )
        .join("")}
      <button class="btn btn-soft btn-block" data-act="addSig">${icon("upload")} افزودن عکس امضا</button>
    </div>

    <div class="card card-pad stack-sm">
      <div class="card-head" style="padding:0"><h2>پیش‌فرض‌ها</h2></div>
      <div class="grid2">
        <div class="field"><span>واحد پول</span>
          <select class="select" data-s="unit">
            <option value="ریال"${s.unit === "ریال" ? " selected" : ""}>ریال</option>
            <option value="تومان"${s.unit === "تومان" ? " selected" : ""}>تومان</option>
          </select></div>
        <div class="field"><span>جداکنندهٔ هزارگان</span>
          <select class="select" data-s="sep">
            <option value="."${s.sep === "." ? " selected" : ""}>نقطه</option>
            <option value=","${s.sep === "," ? " selected" : ""}>ویرگول</option>
          </select></div>
        <div class="field"><span>ارقام روی فاکتور</span>
          <select class="select" data-s="digits">
            <option value="en"${s.digits === "en" ? " selected" : ""}>انگلیسی</option>
            <option value="fa"${s.digits === "fa" ? " selected" : ""}>فارسی</option>
          </select></div>
        <div class="field"><span>جملهٔ پایانی</span>
          <input class="input" data-s="closing" value="${esc(s.closing)}" /></div>
      </div>
      <div class="field"><span>متن پیش‌فرض بالای جدول</span>
        <input class="input" data-s="subjectDefault" value="${esc(s.subjectDefault)}" /></div>
      <div class="grid2">
        <div class="field"><span>مهلت پیش‌فرض پرداخت (روز)</span>
          <input class="input" dir="ltr" inputmode="numeric" data-s="dueDays" value="${esc(toFa(s.dueDays || 0))}" /></div>
        <div class="field"><span>رنگ برنامه</span>
          <div class="swatches">
            ${Object.entries(ACCENT_HEX)
              .map(
                ([k, v]) =>
                  `<button type="button" class="swatch${store.state.accent === k ? " is-on" : ""}" data-act="accent" data-value="${k}" style="--sw:${v}" aria-label="${ACCENT_FA[k]}"></button>`,
              )
              .join("")}
          </div>
        </div>
      </div>
      <div class="field"><span>شرح‌های آماده (هر خط یک مورد)</span>
        <textarea class="textarea" rows="4" data-s="presets">${esc(s.presets)}</textarea></div>
    </div>

    <div class="card card-pad stack-sm">
      <div class="card-head" style="padding:0"><h2>پشتیبان‌گیری</h2></div>
      <p class="muted tiny" style="margin:0">همهٔ شرکت‌ها، صورت‌حساب‌ها و تنظیمات در یک فایل ذخیره می‌شود.</p>
      <div class="grid2">
        <button class="btn" data-act="backup">${icon("download")} دانلود پشتیبان</button>
        <button class="btn" data-act="restore">${icon("upload")} بازگردانی</button>
      </div>
    </div>

    <div class="card card-pad stack-sm">
      <div class="card-head" style="padding:0"><h2>همگام‌سازی با همکار</h2></div>
      ${syncHtml()}
    </div>

    <p class="form-error" id="set-error" hidden></p>
    <div style="height:72px"></div>
    <div class="savebar">
      <div class="savebar-inner">
        <button class="btn btn-primary btn-lg btn-block" data-act="saveSettings">${icon("check")} ذخیرهٔ تنظیمات</button>
      </div>
    </div>
  </div>`;
}

function syncHtml() {
  const s = store.state.sync;
  const meta =
    s.mode === "local"
      ? { label: "فقط روی این گوشی", cls: "pill--draft" }
      : s.status === "loading"
        ? { label: "در حال خواندن", cls: "pill--sent" }
        : s.status === "saving"
          ? { label: "در حال فرستادن", cls: "pill--sent" }
          : s.status === "saved"
            ? { label: "هم‌گام", cls: "pill--paid" }
            : s.status === "offline"
              ? { label: "آفلاین — فعلاً محلی", cls: "pill--draft" }
              : s.status === "error"
                ? { label: "خطا", cls: "pill--draft" }
                : { label: "فعال", cls: "pill--sent" };

  const errorText = {
    auth: "کلید با تنظیمات سرور یکی نیست.",
    setup: "تنظیمات سرور (SHARED_KEY و D1) کامل نیست.",
    noapi: "این نسخه از دامنه، همگام‌سازی ندارد.",
    offline: "به اینترنت وصل نیست.",
  }[s.error] || (s.error ? "خطای سرور: " + s.error : "");

  const when = s.at ? new Date(s.at).toLocaleTimeString("fa-IR") : "";

  return `<div class="stack-sm">
    <div style="display:flex;align-items:center;gap:8px">
      <span class="pill ${meta.cls}">${meta.label}</span>
      <span class="muted tiny" style="flex:1">${when ? `آخرین هم‌گام‌سازی: ${when}` : ""}</span>
      ${s.mode !== "local" ? `<button class="btn btn-sm btn-primary" data-act="syncNow">هم‌گام‌سازی</button>` : ""}
    </div>
    <div class="field"><span>کلید مشترک</span>
      <input class="input" dir="ltr" type="password" data-sync-key value="${esc(syncKeyValue())}" placeholder="یک عبارت طولانی و محرمانه" /></div>
    <div class="field"><span>آدرس سرور (اختیاری)</span>
      <input class="input" dir="ltr" type="url" data-sync-url value="${esc(
        sync.getUrl(),
      )}" placeholder="https://sorathesab-sync.xxx.workers.dev" /></div>
    <div class="grid2">
      <button class="btn btn-sm btn-primary" data-act="syncSaveKey">${icon("check")} ذخیره</button>
      <button class="btn btn-sm btn-danger" data-act="syncClearKey"${
        sync.getKey() ? "" : " disabled"
      }>قطع هم‌گام‌سازی</button>
    </div>
    ${errorText ? `<p class="form-error" style="margin:0">${esc(errorText)}</p>` : ""}
  </div>`;
}

function readS() {
  const s = ensureS();
  document.querySelectorAll("[data-s]").forEach((el) => {
    const k = el.dataset.s;
    s[k] = el.type === "checkbox" ? el.checked : el.value;
  });
  document.querySelectorAll("[data-acc-i]").forEach((el) => {
    const i = Number(el.dataset.accI);
    const acc = s.accounts[i];
    if (acc) acc[el.dataset.accK] = el.value;
  });
  document.querySelectorAll("[data-sig-i]").forEach((el) => {
    const i = Number(el.dataset.sigI);
    if (s.signatures[i]) s.signatures[i].name = el.value;
  });
  return s;
}

function saveSettingsFromForm() {
  const s = readS();
  s.lhMm = Math.min(80, num(s.lhMm));
  s.dueDays = Math.min(365, Math.max(0, num(s.dueDays) || 0));
  s.accounts = s.accounts
    .map((a) => ({
      ...a,
      bank: String(a.bank || "").trim(),
      holder: String(a.holder || "").trim(),
      card: toEn(a.card).replace(/\D/g, ""),
      sheba: toEn(a.sheba).replace(/\s/g, "").toUpperCase(),
    }))
    .filter((a) => a.card || a.sheba);
  s.signatures = s.signatures.map((g) => ({ ...g, name: String(g.name || "").trim() || "امضا" }));
  const err = store.saveSettings(s);
  if (err) {
    const el = document.getElementById("set-error");
    if (el) {
      el.textContent = err;
      el.hidden = false;
    }
    return;
  }
  sDraft = null;
  sSource = null;
  toast("تنظیمات ذخیره شد.");
  store.refresh();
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

/* ======================= actions ======================= */

const ACTIONS = {
  newCompany: () => store.openCompanyForm(),
  openCompany: (_el, id) => store.openCompanyDetail(id),
  accent: (el) => {
    store.setAccent(el.dataset.value);
  },
  editCompany: (_el, id) => {
    const c = store.state.companies.find((x) => x.id === id);
    if (c) store.openCompanyForm(c);
  },
  saveCompany: () => saveCompanyFromForm(),
  cancelCompany: () => store.closeCompanyForm(),
  newInvoice: (_el, id) => store.openNew(id),
  delCompany: (_el, id) => {
    if (armDelete !== id) {
      armDelete = id;
      toast("برای حذف دوباره بزنید.");
      store.refresh();
      setTimeout(() => {
        if (armDelete === id) {
          armDelete = null;
          store.refresh();
        }
      }, 4000);
      return;
    }
    armDelete = null;
    if (store.deleteCompany(id)) toast("شرکت حذف شد.");
  },
  addAcc: () => {
    const s = readS();
    if (s.accounts.length >= 6) {
      toast("حداکثر شش کارت.", "bad");
      return;
    }
    s.accounts.push({ id: "a_" + uid(), bank: "", holder: "", card: "", sheba: "" });
    store.refresh();
  },
  delAcc: (_el, id) => {
    const s = readS();
    s.accounts = s.accounts.filter((a) => a.id !== id);
    store.refresh();
  },
  delSig: (_el, id) => {
    const s = readS();
    s.signatures = s.signatures.filter((g) => g.id !== id);
    store.refresh();
  },
  addSig: async () => {
    const s = readS();
    if (s.signatures.length >= 4) {
      toast("حداکثر چهار امضا.", "bad");
      return;
    }
    const file = await pickFile("image/*");
    if (!file) return;
    try {
      const img = await readSignature(file);
      s.signatures.push({ id: "g_" + uid(), name: `امضا ${toFa(s.signatures.length + 1)}`, img });
      store.refresh();
      toast("امضا اضافه شد. یادتان نرود ذخیره کنید.");
    } catch {
      toast("تصویر خوانده نشد.", "bad");
    }
  },
  saveSettings: () => saveSettingsFromForm(),
  reloadApp: async () => {
    /* اگر نسخهٔ کهنه از کش می‌آمد، این دکمه کش و سرویس‌ورکر را پاک می‌کند. */
    toast("در حال پاک‌کردن کش و بارگذاری تازه…");
    try {
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if (window.caches) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
    } catch {
      /* پاک نشد، با بارگذاری تازه ادامه می‌دهیم */
    }
    const url = location.href.split("#")[0];
    location.replace(url + (url.includes("?") ? "&" : "?") + "fresh=" + Date.now());
  },
  syncSaveKey: () => {
    const url = String(document.querySelector("[data-sync-url]")?.value || "").trim();
    const value = String(document.querySelector("[data-sync-key]")?.value || "").trim();
    if (url && !/^https:\/\/[^\s]+$/i.test(url)) {
      toast("آدرس سرور باید با https:// شروع شود.", "bad");
      return;
    }
    if (value.length < 8) {
      toast("کلید باید حداقل ۸ نویسه باشد.", "bad");
      return;
    }
    sync.setUrl(url);
    store.setSyncKey(value);
    store.refresh();
    toast("در حال هم‌گام‌سازی…");
    void store.syncNow();
  },
  syncClearKey: () => {
    store.setSyncKey("");
    store.refresh();
    toast("همگام‌سازی قطع شد. داده‌ها روی همین گوشی می‌مانند.");
  },
  syncNow: async () => {
    const res = await store.syncNow();
    store.refresh();
    if (res === "ok") toast("هم‌گام شد.");
    else if (res === "offline") toast("به اینترنت وصل نیست.", "bad");
    else if (res === "local") toast("کلید مشترک ثبت نشده.", "bad");
  },
  backup: async () => {
    const docs = [...store.state.companies, ...store.state.invoices, store.state.settings];
    await saveFile(`sorathesab-backup-${jToday().replace(/\//g, "-")}.json`, JSON.stringify({ app: "sorathesab", version: 1, docs }));
    toast("فایل پشتیبان آماده شد.");
  },
  restore: async () => {
    const file = await pickFile("application/json,.json");
    if (!file) return;
    try {
      toast(store.restoreDocs(await file.text()));
      sDraft = null;
      sSource = null;
      store.refresh();
    } catch {
      toast("فایل پشتیبان معتبر نیست.", "bad");
    }
  },
};

export function html() {
  return store.state.view === "settings" ? settingsHtml() : companiesHtml();
}

export function mount(root) {
  root.addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    const fn = ACTIONS[el.dataset.act];
    if (!fn) return;
    e.preventDefault();
    fn(el, el.dataset.id);
  });

  /* هر تایپ در حافظهٔ کاری می‌نشیند تا رندر دوباره (مثلاً تغییر تم) آن را از بین نبرد. */
  const keep = (e) => {
    const t = e.target;
    if (!t || !t.dataset) return;
    if (store.state.view === "settings") {
      readS();
      return;
    }
    if (store.state.companyDraft && t.dataset.c) {
      store.state.companyDraft[t.dataset.c] = t.value;
    }
  };
  root.addEventListener("input", keep);
  root.addEventListener("change", keep);
}
