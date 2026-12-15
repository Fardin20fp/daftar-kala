/* حالت برنامه: ذخیره‌سازی محلی + کنش‌ها (بدون کتابخانه). */
import {
  blankCompany,
  defAccIds,
  fixGoods,
  invoiceFromGoods,
  newInvoice,
  normCompanyName,
  normSettings,
  uid,
} from "./model.js";
import { GOODS_SEED } from "./seed.js";
import * as sync from "./sync.js";
import { toast } from "./ui.js";

const LS = "sorathesab-v1";
const GK = "customs_entries_v1";
const THEME_KEY = "invoice_theme";
const ACCENT_KEY = "invoice_accent";
const IMPORT_FLAG = "customs_initial_import_v5";

const SAVE_FAIL = "ذخیره انجام نشد. حافظهٔ مرورگر پر است یا بسته شده.";

export const ACCENTS = ["teal", "blue", "violet", "amber", "navy"];

export const state = {
  ready: false,
  theme: "light",
  accent: "teal",
  view: "home",
  detailId: null,
  companyId: null,
  editor: null,
  pane: "form",
  companyDraft: null,
  returnToEdit: false,
  companies: [],
  invoices: [],
  settings: normSettings(null),
  goods: [],
  cache: {},
  filter: { q: "", co: "", st: "" },
  sync: { mode: "local", status: "idle", rev: 0, at: 0, error: "" },
};

const subs = new Set();

export function subscribe(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}

function emit() {
  for (const fn of subs) fn();
}

export function refresh() {
  emit();
}

function set(patch) {
  Object.assign(state, patch);
  emit();
}

/* ---------------- ابر / همگام‌سازی ---------------- */
/* یک سند مشترک بین دو گوشی. برای هر فاکتور/شرکت نسخهٔ تازه‌تر (updatedAt) می‌ماند،
   پس دو نفر می‌توانند هم‌زمان فاکتورهای جدا بسازند. حذف‌ها «سنگ‌قبر» می‌گیرند تا
   از گوشی دیگر برنگردند. */

const TOMB = "sorathesab_tombstones_v1";

let pushTimer = 0;
let pushing = false;
let applying = false;

function setSync(patch) {
  set({ sync: { ...state.sync, ...patch } });
}

function dirty() {
  if (applying || !sync.hasKey()) return;
  window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => void push(), 900);
}

function readTombs() {
  try {
    const raw = JSON.parse(localStorage.getItem(TOMB) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

let tombs = readTombs();

function saveTombs() {
  try {
    localStorage.setItem(TOMB, JSON.stringify(tombs));
  } catch {
    /* بی‌حافظه */
  }
}

function bury(id) {
  if (!id) return;
  tombs[id] = Date.now();
  saveTombs();
}

function stamp(d) {
  return Number(d && (d.updatedAt || d.updated || d.createdAt)) || 0;
}

function snapshot() {
  return {
    settings: state.settings,
    companies: state.companies,
    invoices: state.invoices,
    goods: state.goods,
    tombs,
  };
}

/** سند سرور را با دادهٔ همین گوشی یکی می‌کند: تازه‌تر برنده است. */
function mergeRemote(remote) {
  const merged = { ...state.cache };
  let incoming = 0;

  const put = (id, rec) => {
    const cur = merged[id];
    if (!cur) {
      merged[id] = rec;
      incoming++;
      return;
    }
    if (stamp(rec) > stamp(cur)) {
      merged[id] = rec;
      incoming++;
    }
  };

  const remoteTombs = remote && typeof remote.tombs === "object" && remote.tombs ? remote.tombs : {};
  for (const [id, t] of Object.entries(remoteTombs)) {
    const mine = Number(tombs[id]) || 0;
    if ((Number(t) || 0) > mine) tombs[id] = Number(t) || 0;
  }
  saveTombs();

  if (remote && remote.settings) put("settings", normSettings(remote.settings));
  for (const c of (remote && remote.companies) || []) {
    if (c && c.id) put(c.id, { ...c, kind: "company" });
  }
  for (const i of (remote && remote.invoices) || []) {
    if (i && i.id) put(i.id, { ...i, kind: "invoice" });
  }

  for (const [id, t] of Object.entries(tombs)) {
    const rec = merged[id];
    if (rec && stamp(rec) <= (Number(t) || 0)) {
      delete merged[id];
      incoming++;
    }
  }

  const goodsMap = new Map(state.goods.map((g) => [g.id, g]));
  for (const g of (remote && remote.goods) || []) {
    if (!g || !g.id) continue;
    const cur = goodsMap.get(g.id);
    if (!cur || stamp(g) > stamp(cur)) {
      goodsMap.set(g.id, fixGoods(g));
      incoming++;
    }
  }
  for (const [id, t] of Object.entries(tombs)) {
    const cur = goodsMap.get(id);
    if (cur && stamp(cur) <= (Number(t) || 0)) goodsMap.delete(id);
  }

  return { cache: merged, goods: [...goodsMap.values()], incoming };
}

/** سند یکی‌شده را روی همین گوشی می‌نشاند (بدون فرستادن دوباره). */
function applyRemote(remote) {
  const r = mergeRemote(remote);
  applying = true;
  try {
    persist(LS, r.cache);
    persist(GK, r.goods);
    set({ ...derive(r.cache), goods: r.goods });
  } finally {
    applying = false;
  }
  return r.incoming;
}

export function isOnline() {
  return typeof navigator === "undefined" || navigator.onLine !== false;
}

async function pushAttempt(depth = 0) {
  const res = await sync.push(state.sync.rev, snapshot());
  if (!res.conflict) return res;

  if (depth >= 2) return { conflict: true };

  if (!res.rev) {
    /* سند روی سرور خالی شده؛ از صفر می‌نویسیم. */
    return await sync.push(0, snapshot());
  }

  const incoming = applyRemote(res.data);
  if (incoming) toast(`${incoming} تغییر از گوشی دیگر خوانده شد.`);
  setSync({ rev: Number(res.rev) || 0 });
  return await pushAttempt(depth + 1);
}

export async function push() {
  if (!sync.hasKey() || pushing || !isOnline()) return;
  pushing = true;
  setSync({ status: "saving" });
  try {
    const res = await pushAttempt();
    if (res.conflict) {
      setSync({ status: "error", error: "تعارض" });
    } else {
      setSync({ rev: res.rev, status: "saved", at: Date.now(), error: "" });
    }
  } catch (err) {
    setSync({ status: "error", error: String((err && err.code) || err) });
  } finally {
    pushing = false;
  }
}

export async function pull() {
  if (!sync.hasKey()) {
    setSync({ status: "off", error: "" });
    return "local";
  }
  if (!isOnline()) {
    setSync({ status: "offline", error: "" });
    return "offline";
  }
  setSync({ status: "loading", error: "" });
  try {
    const res = await sync.pull();
    const incoming = res.data ? applyRemote(res.data) : 0;
    setSync({ rev: res.rev, status: "saved", at: Date.now(), error: "" });
    if (incoming) {
      toast(`${incoming} تغییر از گوشی دیگر خوانده شد.`);
      await push();
    }
    return "ok";
  } catch (err) {
    const c = String((err && err.code) || err);
    setSync({ status: "error", error: c });
    return c;
  }
}

export function setSyncKey(value) {
  sync.setKey(value);
  setSync({ mode: value ? "shared" : "local", status: "idle", rev: 0, error: "" });
}

/** آدرس سرور همگام‌سازی از نشانی برنامه (#s=…) خوانده می‌شود. */
export function setSyncUrl(value) {
  sync.setUrl(value);
  if (sync.hasKey()) setSync({ mode: "shared", status: "idle", error: "" });
}

export async function syncNow() {
  const res = await pull();
  if (res === "ok") await push();
  return res;
}

function persist(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    dirty();
    return true;
  } catch {
    return false;
  }
}

function isDoc(d) {
  if (!d || typeof d !== "object") return false;
  if (d.kind === "settings") return true;
  if (typeof d.id !== "string" || !d.id) return false;
  if (d.kind === "company") return typeof d.name === "string";
  if (d.kind === "invoice") return Array.isArray(d.items) && typeof d.no === "string";
  return false;
}

function readCache() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS) || "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
}

function derive(cache) {
  const companies = [];
  const invoices = [];
  let settings = normSettings(null);
  for (const d of Object.values(cache)) {
    if (!d || typeof d !== "object") continue;
    if (d.kind === "company") companies.push(d);
    else if (d.kind === "invoice") invoices.push(d);
    else if (d.kind === "settings") settings = normSettings(d);
  }
  companies.sort((a, b) => String(a.name).localeCompare(String(b.name), "fa"));
  invoices.sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.createdAt || 0) - (a.createdAt || 0));
  return { companies, invoices, settings, cache };
}

function importGoods() {
  try {
    if (localStorage.getItem(IMPORT_FLAG) === "1") return;
    const raw = localStorage.getItem(GK);
    if (raw === null || raw === "[]") {
      localStorage.setItem(GK, JSON.stringify(GOODS_SEED));
    }
    localStorage.setItem(IMPORT_FLAG, "1");
  } catch {
    /* بدون حافظه هم با داده‌های موجود ادامه می‌دهیم */
  }
}

function loadGoods() {
  try {
    const d = JSON.parse(localStorage.getItem(GK) || "[]");
    return Array.isArray(d) ? d.filter((x) => x && typeof x === "object").map(fixGoods) : [];
  } catch {
    return [];
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* فقط به‌خاطر سپرده نمی‌شود */
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "dark" ? "#0b1211" : "#0F6E62");
}

function applyAccent(accent) {
  document.documentElement.dataset.accent = accent;
  try {
    localStorage.setItem(ACCENT_KEY, accent);
  } catch {
    /* فقط به‌خاطر سپرده نمی‌شود */
  }
}

/* ---------------- lifecycle ---------------- */

const BROWSER_SYNC = "sorathesab_browser_sync_v1";

export function init() {
  if (state.ready) return;
  importGoods();
  let saved = null;
  let accent = "teal";
  try {
    saved = localStorage.getItem(THEME_KEY);
    accent = localStorage.getItem(ACCENT_KEY) || "teal";
  } catch {
    saved = null;
  }
  const theme =
    saved === "dark" || saved === "light"
      ? saved
      : window.matchMedia?.("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
  if (!ACCENTS.includes(accent)) accent = "teal";
  applyTheme(theme);
  applyAccent(accent);
  const cache = readCache();
  state.ready = true;
  const shared = sync.hasKey();
  const mode = shared ? "shared" : "local";
  const status = shared ? (isOnline() ? "loading" : "offline") : "off";
  set({ theme, accent, goods: loadGoods(), ...derive(cache), sync: { ...state.sync, mode, status } });
  if (shared) void syncNow();
}

export function toggleTheme() {
  const theme = state.theme === "dark" ? "light" : "dark";
  applyTheme(theme);
  set({ theme });
}

export function setAccent(accent) {
  const value = ACCENTS.includes(accent) ? accent : "teal";
  applyAccent(value);
  set({ accent: value });
}

/* ---------------- navigation ---------------- */

export function setFilter(patch) {
  set({ filter: { ...state.filter, ...patch } });
}

export function go(view) {
  set({
    view,
    editor: null,
    companyDraft: null,
    returnToEdit: false,
    pane: "form",
    companyId: view === "company" ? state.companyId : null,
  });
}

export function openDetail(id) {
  set({ view: "detail", detailId: id, editor: null });
}

export function openCompanyDetail(id) {
  set({ view: "company", companyId: id, editor: null, companyDraft: null });
}

export function openNew(clientId) {
  const id = clientId || state.filter.co || "";
  set({
    view: "edit",
    editor: newInvoice(state.settings, state.companies, state.invoices, id),
    pane: "form",
    companyDraft: null,
  });
}

export function openEdit(id) {
  const inv = state.invoices.find((i) => i.id === id);
  if (!inv) return;
  set({ view: "edit", editor: JSON.parse(JSON.stringify(inv)), pane: "form", detailId: id });
}

export function openCopy(id) {
  const src = state.invoices.find((i) => i.id === id);
  if (!src) return;
  const copy = JSON.parse(JSON.stringify(src));
  const fresh = newInvoice(state.settings, state.companies, state.invoices);
  copy.id = "inv_" + uid();
  copy.no = fresh.no;
  copy.date = fresh.date;
  copy.status = "draft";
  copy.createdAt = Date.now();
  copy.title = "";
  delete copy.sentAt;
  delete copy.paidAt;
  delete copy.updatedAt;
  copy.items = copy.items.map((x) => ({ ...x, id: uid(), ref: "" }));
  set({ view: "edit", editor: copy, pane: "form" });
}

export function setEditor(inv) {
  state.editor = inv;
}

export function setPane(pane) {
  set({ pane });
}

/* ---------------- invoices ---------------- */

export function saveInvoice(inv) {
  const client = state.companies.find((c) => c.id === inv.clientId);
  const next = {
    ...inv,
    kind: "invoice",
    clientName: client?.name || inv.clientName,
    updatedAt: Date.now(),
  };
  const cache = { ...state.cache, [next.id]: next };
  if (!persist(LS, cache)) {
    fail(SAVE_FAIL);
    return false;
  }
  state.ready = true;
  set({ ...derive(cache), view: "detail", detailId: next.id, editor: null });
  return true;
}

export function cancelEditor() {
  const id = state.editor?.id;
  const exists = !!id && state.invoices.some((i) => i.id === id);
  set({ editor: null, view: exists ? "detail" : "list", detailId: exists ? id : state.detailId });
}

export function setStatus(id, status) {
  const inv = state.invoices.find((i) => i.id === id);
  if (!inv) return;
  const n = { ...inv, status, updatedAt: Date.now() };
  if (status === "sent" && !n.sentAt) n.sentAt = Date.now();
  if (status === "paid") n.paidAt = Date.now();
  else delete n.paidAt;
  const cache = { ...state.cache, [id]: n };
  if (!persist(LS, cache)) return fail(SAVE_FAIL);
  set(derive(cache));
}

export function setOrientation(id, orientation) {
  const inv = state.invoices.find((i) => i.id === id);
  if (!inv) return;
  const cache = { ...state.cache, [id]: { ...inv, orientation, updatedAt: Date.now() } };
  if (!persist(LS, cache)) return fail(SAVE_FAIL);
  set(derive(cache));
}

export function deleteInvoice(id) {
  const removed = state.invoices.find((i) => i.id === id) || null;
  const cache = { ...state.cache };
  delete cache[id];
  bury(id);
  if (!persist(LS, cache)) {
    fail(SAVE_FAIL);
    return null;
  }
  set({ ...derive(cache), view: "list", detailId: null });
  return removed;
}

/** بازگرداندن فاکتوری که همین حالا حذف شده (دکمهٔ «بازگردانی»). */
export function restoreInvoice(inv) {
  if (!inv || !inv.id) return false;
  const cache = { ...state.cache, [inv.id]: { ...inv, kind: "invoice", updatedAt: Date.now() } };
  delete tombs[inv.id];
  saveTombs();
  if (!persist(LS, cache)) return fail(SAVE_FAIL);
  set({ ...derive(cache), view: "detail", detailId: inv.id });
  return true;
}

export function addSample() {
  const [co, inv] = samplePair();
  const cache = { ...state.cache, [co.id]: co, [inv.id]: inv };
  if (!persist(LS, cache)) return fail(SAVE_FAIL);
  set(derive(cache));
}

/* ---------------- companies ---------------- */

export function openCompanyForm(co, backToEdit) {
  set({
    view: "companies",
    companyDraft: co ? JSON.parse(JSON.stringify(co)) : blankCompany(),
    returnToEdit: !!backToEdit,
    editor: backToEdit ? state.editor : null,
  });
}

export function closeCompanyForm() {
  const back = state.returnToEdit;
  set({ companyDraft: null, returnToEdit: false, view: back ? "edit" : "companies" });
}

export function saveCompany(co) {
  const id = co.id || "co_" + uid();
  const next = { ...co, id, kind: "company", updatedAt: Date.now() };
  const cache = { ...state.cache, [id]: next };
  delete tombs[id];
  saveTombs();
  if (!persist(LS, cache)) return fail(SAVE_FAIL);
  const back = state.returnToEdit;
  set({ ...derive(cache), companyDraft: null, returnToEdit: false });
  if (back) {
    const ed = state.editor;
    if (ed) {
      set({
        view: "edit",
        pane: "form",
        editor: {
          ...ed,
          clientId: id,
          clientName: next.name,
          qtyLabel: next.qtyLabel || ed.qtyLabel,
          accountIds: defAccIds(state.settings, next),
        },
      });
    } else {
      openNew(id);
    }
  }
}

export function deleteCompany(id) {
  if (state.invoices.some((x) => x.clientId === id)) {
    fail("این شرکت صورت‌حساب دارد. اول صورت‌حساب‌هایش را حذف کنید.");
    return false;
  }
  const cache = { ...state.cache };
  delete cache[id];
  bury(id);
  if (!persist(LS, cache)) {
    fail(SAVE_FAIL);
    return false;
  }
  set(derive(cache));
  return true;
}

/** بازگرداندن شرکتی که همین حالا حذف شده. */
export function restoreCompany(co) {
  if (!co || !co.id) return false;
  const cache = { ...state.cache, [co.id]: { ...co, kind: "company", updatedAt: Date.now() } };
  delete tombs[co.id];
  saveTombs();
  if (!persist(LS, cache)) return fail(SAVE_FAIL);
  set(derive(cache));
  return true;
}

/* ---------------- settings ---------------- */

export function saveSettings(s) {
  const body = { ...s, kind: "settings", updatedAt: Date.now() };
  if (JSON.stringify(body).length > 400000) return "حجم امضاها زیاد است. تعداد امضاها را کمتر کنید.";
  const cache = { ...state.cache, settings: body };
  if (!persist(LS, cache)) return SAVE_FAIL;
  set(derive(cache));
  return null;
}

export function restoreDocs(text) {
  const j = JSON.parse(text);
  if (!j || j.app !== "sorathesab" || !Array.isArray(j.docs)) throw new Error("bad");
  const cache = { ...state.cache };
  let n = 0;
  for (const d of j.docs) {
    if (!isDoc(d)) continue;
    const id = d.kind === "settings" ? "settings" : d.id;
    cache[id] = d.kind === "settings" ? normSettings(d) : d;
    n++;
  }
  if (!n) throw new Error("empty");
  for (const d of j.docs) {
    if (!isDoc(d)) continue;
    delete tombs[d.kind === "settings" ? "settings" : d.id];
  }
  saveTombs();
  if (!persist(LS, cache)) return SAVE_FAIL;
  set(derive(cache));
  return `${n} مورد بازگردانی شد`;
}

/* ---------------- goods ---------------- */

export function saveGoodsEntry(entry) {
  const goods = state.goods.slice();
  const i = goods.findIndex((x) => x.id === entry.id);
  const next = fixGoods({ ...entry, updated: Date.now(), updatedAt: Date.now() });
  if (i >= 0) goods[i] = { ...goods[i], ...next };
  else goods.push(next);
  if (!persist(GK, goods)) return fail(SAVE_FAIL);
  set({ goods });
}

export function deleteGoods(id) {
  const removed = state.goods.find((x) => x.id === id) || null;
  const goods = state.goods.filter((x) => x.id !== id);
  bury(id);
  if (!persist(GK, goods)) return fail(SAVE_FAIL);
  set({ goods });
  return removed;
}

/** بازگرداندن یک ورود دفتر کالا که همین حالا حذف شده. */
export function restoreGoodsEntry(entry) {
  if (!entry || !entry.id) return false;
  const goods = state.goods.slice();
  const i = goods.findIndex((x) => x.id === entry.id);
  const next = fixGoods({ ...entry, updatedAt: Date.now() });
  if (i >= 0) goods[i] = next;
  else goods.push(next);
  delete tombs[entry.id];
  saveTombs();
  if (!persist(GK, goods)) return fail(SAVE_FAIL);
  set({ goods });
  return true;
}

export function restoreGoods(text) {
  const d = JSON.parse(text);
  if (!Array.isArray(d)) throw new Error("bad");
  const goods = state.goods.slice();
  const ids = new Set(goods.map((x) => x.id));
  const add = d
    .filter((x) => x && typeof x === "object")
    .map(fixGoods)
    .filter((x) => !ids.has(x.id));
  if (!add.length) return "همهٔ ردیف‌های این فایل از قبل هستند.";
  for (const g of add) delete tombs[g.id];
  saveTombs();
  const next = goods.concat(add);
  if (!persist(GK, next)) return SAVE_FAIL;
  set({ goods: next });
  return `${add.length} ورود جدید اضافه شد`;
}

export function sendGoodsToInvoice(rows) {
  if (!rows.length) {
    fail("ورودی‌ای انتخاب نشده است.");
    return false;
  }
  const names = [...new Set(rows.map((x) => normCompanyName(x.company)).filter(Boolean))];
  if (names.length > 1) {
    fail("فقط ورودی‌های یک شرکت را با هم انتخاب کنید.");
    return false;
  }
  const companyName = String(rows[0]?.company || "").trim();
  let co = state.companies.find((c) => normCompanyName(c.name) === normCompanyName(companyName));
  if (!co && companyName) {
    co = { ...blankCompany(), id: "co_" + uid(), name: companyName };
    const cache = { ...state.cache, [co.id]: co };
    if (!persist(LS, cache)) {
      fail(SAVE_FAIL);
      return false;
    }
    set(derive(cache));
  }
  if (!co) {
    fail("نام شرکت حمل در ورودی خالی است. اول شرکت را ثبت کنید.");
    return false;
  }
  const inv = invoiceFromGoods(rows, state.settings, state.companies, state.invoices, co);
  set({ view: "edit", editor: inv, pane: "form" });
  return true;
}

/* ---------------- helpers ---------------- */

function fail(message) {
  toast(message, "bad");
  return message;
}

function samplePair() {
  const cid = "co_" + uid();
  const co = {
    kind: "company",
    id: cid,
    name: "مدرن ترابر پارس",
    prefix: "شرکت محترم",
    qtyLabel: "تعداد کامیون",
    contact: "",
    phone: "",
    address: "",
    accountId: "",
  };
  const refs = ["30101-1482272", "30101-1483394", "30100-20823530", "30100-20823594", "10110-566086"];
  const inv = {
    kind: "invoice",
    id: "inv_" + uid(),
    no: "1405-0001",
    date: "1405/08/20",
    clientId: cid,
    clientName: co.name,
    subject: "احتراماً شرح هزینه‌های انتخاب به شرح ذیل ارسال می‌گردد.",
    items: refs.map((r) => ({
      id: uid(),
      desc: "هزینه‌های انجام امور گمرکی پروانه ترانزیت",
      ref: r,
      owner: "پتروشیمی انتخاب",
      qty: 1,
      unit: 40000000,
    })),
    discount: 0,
    vatPct: 0,
    unit: "ریال",
    qtyLabel: "تعداد کامیون",
    priceLabel: "هزینه هر کامیون",
    status: "sent",
    note: "",
    title: "",
    createdAt: Date.now(),
    sentAt: Date.now(),
  };
  return [co, inv];
}
