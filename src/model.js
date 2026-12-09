/* Domain model: dates, money, invoice math, factories. Pure functions only. */

export const UNITS = ["بسته", "کارتن", "عدد", "پالت", "تن", "کیلوگرم", "نگله", "کانتینر"];

export const DEFAULTS = {
  kind: "settings",
  issuer: "فردین پیرالو",
  tagline: "خدمات ترخیص کالا و ترانزیت",
  phone: "",
  address: "",
  sep: ".",
  unit: "ریال",
  signatures: [],
  digits: "en",
  lh: true,
  lhMm: 35,
  subjectDefault: "احتراماً شرح هزینه‌های انجام امور گمرکی پروانه ترانزیت به شرح ذیل ارسال می‌گردد:",
  accounts: [
    {
      id: "a_1",
      bank: "",
      card: "6219861923094626",
      holder: "آقای فردین پیرالو",
      sheba: "IR640560611828005325161401",
    },
  ],
  closing: "با تشکر",
  dueDays: 0,
  presets:
    "هزینه‌های انجام امور گمرکی پروانه ترانزیت\nکرایه حمل بین‌المللی\nهزینه ترخیص کالا\nهزینه توقف و انبارداری",
};

const FA = "۰۱۲۳۴۵۶۷۸۹";
const AR = "٠١٢٣٤٥٦٧٨٩";

export function toFa(s) {
  return String(s ?? "").replace(/\d/g, (d) => FA[Number(d)] ?? d);
}

export function toEn(s) {
  return String(s ?? "")
    .replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(AR.indexOf(d)));
}

export function num(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  const n = parseInt(toEn(v).replace(/[^\d]/g, ""), 10);
  return Number.isFinite(n) ? n : 0;
}

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => {
    if (c === "&") return "&amp;";
    if (c === "<") return "&lt;";
    if (c === ">") return "&gt;";
    if (c === '"') return "&quot;";
    return "&#39;";
  });
}

export function uid() {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}

export function fmtNum(n, sep = ".") {
  const sign = n < 0 ? "-" : "";
  return sign + String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

export function money(n, sep = ".") {
  return toFa(fmtNum(n, sep));
}

export function groupCard(c) {
  return String(c || "")
    .replace(/\D/g, "")
    .replace(/(\d{4})(?=\d)/g, "$1 ")
    .trim();
}

export function norm(s) {
  return toEn(s)
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\s\-_]+/g, "");
}

export function normCompanyName(s) {
  return String(s || "")
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[\s\u200c]+/g, "")
    .trim();
}

/* ---------------- Jalali dates ---------------- */

export function jal(d) {
  try {
    const p = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(d);
    const g = (t) => (p.find((x) => x.type === t)?.value || "").replace(/\D/g, "");
    return `${g("year")}/${g("month").padStart(2, "0")}/${g("day").padStart(2, "0")}`;
  } catch {
    return g2j(d);
  }
}

function g2j(d) {
  const gy = d.getFullYear();
  const gm = d.getMonth() + 1;
  const gd = d.getDate();
  const gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    355666 +
    365 * gy +
    Math.trunc((gy2 + 3) / 4) -
    Math.trunc((gy2 + 99) / 100) +
    Math.trunc((gy2 + 399) / 400) +
    gd +
    (gdm[gm - 1] ?? 0);
  let jy = -1595 + 33 * Math.trunc(days / 12053);
  days %= 12053;
  jy += 4 * Math.trunc(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.trunc((days - 1) / 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + Math.trunc(days / 31) : 7 + Math.trunc((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return `${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`;
}

export function toDate(jy, jm, jd) {
  jy += 1595;
  let days =
    -355668 +
    365 * jy +
    Math.trunc(jy / 33) * 8 +
    Math.trunc(((jy % 33) + 3) / 4) +
    jd +
    (jm < 7 ? (jm - 1) * 31 : (jm - 7) * 30 + 186);
  let gy = 400 * Math.trunc(days / 146097);
  days %= 146097;
  if (days > 36524) {
    gy += 100 * Math.trunc(--days / 36524);
    days %= 36524;
    if (days >= 365) days++;
  }
  gy += 4 * Math.trunc(days / 1461);
  days %= 1461;
  if (days > 365) {
    gy += Math.trunc((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let gd = days + 1;
  const leap = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
  const sal = [0, 31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 0;
  for (gm = 0; gm < 13 && gd > (sal[gm] ?? 0); gm++) gd -= sal[gm] ?? 0;
  return new Date(gy, gm - 1, gd, 12);
}

export function jToday() {
  return jal(new Date());
}

export function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return jal(d);
}

export function normDate(v) {
  const raw = toEn(v).trim().replace(/[-.]/g, "/");
  const m = raw.match(/^(\d{2,4})\/(\d{1,2})\/(\d{1,2})$/);
  if (!m) return raw;
  let y = m[1] ?? "";
  if (y.length === 2) y = "14" + y;
  return `${y}/${(m[2] ?? "").padStart(2, "0")}/${(m[3] ?? "").padStart(2, "0")}`;
}

export function isJDate(v) {
  const m = String(v).match(/^(\d{4})\/(\d{2})\/(\d{2})$/);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  return y >= 1300 && y <= 1500 && mo >= 1 && mo <= 12 && d >= 1 && d <= (mo <= 6 ? 31 : 30);
}

let dayFmt;

export function dayTitle(s) {
  const m = String(s).match(/^(\d{4})\/(\d{2})\/(\d{2})$/);
  if (dayFmt === undefined) {
    try {
      dayFmt = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    } catch {
      dayFmt = null;
    }
  }
  if (!m || !dayFmt) return toFa(s);
  try {
    const p = dayFmt.formatToParts(toDate(Number(m[1]), Number(m[2]), Number(m[3])));
    const g = (t) => p.find((x) => x.type === t)?.value || "";
    return `${g("weekday")} ${g("day")} ${g("month")} ${g("year")}`.trim();
  } catch {
    return toFa(s);
  }
}

/* ---------------- Jalali calendar helpers ---------------- */

export const J_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

/** «۱۴۰۵/۰۸/۲۰» → { y, m, d } یا null */
export function jParts(value) {
  const m = String(value ?? "").match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return { y, m: mo, d };
}

export function jKey(y, m) {
  return `${y}/${String(m).padStart(2, "0")}`;
}

export function jNormMonth(y, m) {
  let yy = y;
  let mm = m;
  while (mm < 1) {
    mm += 12;
    yy -= 1;
  }
  while (mm > 12) {
    mm -= 12;
    yy += 1;
  }
  return { y: yy, m: mm };
}

export function jMonthLen(y, m) {
  const n = jNormMonth(y, m + 1);
  return Math.round((toDate(n.y, n.m, 1).getTime() - toDate(y, m, 1).getTime()) / 86400000);
}

/** ۰ = شنبه … ۶ = جمعه */
export function jWeekday(y, m, d) {
  return (toDate(y, m, d).getDay() + 1) % 7;
}

export function jCell(y, m, d) {
  return `${y}/${String(m).padStart(2, "0")}/${String(d).padStart(2, "0")}`;
}

export function jAddDays(value, n) {
  const p = jParts(value);
  if (!p) return value;
  const dt = toDate(p.y, p.m, p.d);
  dt.setDate(dt.getDate() + n);
  return jal(dt);
}

/** تعداد روز از a تا b (مثبت یعنی b جلوتر است) */
export function jDiff(a, b) {
  const pa = jParts(a);
  const pb = jParts(b);
  if (!pa || !pb) return 0;
  return Math.round(
    (toDate(pb.y, pb.m, pb.d).getTime() - toDate(pa.y, pa.m, pa.d).getTime()) / 86400000,
  );
}

/** «۲۰ آبان ۱۴۰۵» */
export function jPretty(value) {
  const p = jParts(value);
  if (!p) return toFa(value);
  return `${toFa(p.d)} ${J_MONTHS[p.m - 1]} ${toFa(p.y)}`;
}

/** عنوان ماه از کلید «۱۴۰۵/۰۸» */
export function jMonthTitle(key) {
  const m = String(key || "").match(/^(\d{4})\/(\d{2})$/);
  if (!m) return toFa(key);
  return `${J_MONTHS[Number(m[2]) - 1]} ${toFa(m[1])}`;
}

/** عدد کوتاه برای نمودار: ۱۲.۵ میلیون */
export function shortMoney(n) {
  const v = Math.abs(Math.round(n));
  const sign = n < 0 ? "−" : "";
  const one = (x) => toFa(String(Math.round(x * 10) / 10).replace(/\.0$/, ""));
  if (v >= 1e9) return sign + one(v / 1e9) + " میلیارد";
  if (v >= 1e6) return sign + one(v / 1e6) + " میلیون";
  if (v >= 1e3) return sign + one(v / 1e3) + " هزار";
  return sign + toFa(String(v));
}

/* ---------------- number to Persian words ---------------- */

const ONES = [
  "", "یک", "دو", "سه", "چهار", "پنج", "شش", "هفت", "هشت", "نه", "ده",
  "یازده", "دوازده", "سیزده", "چهارده", "پانزده", "شانزده", "هفده", "هجده", "نوزده",
];
const TENS = ["", "", "بیست", "سی", "چهل", "پنجاه", "شصت", "هفتاد", "هشتاد", "نود"];
const HUND = ["", "یکصد", "دویست", "سیصد", "چهارصد", "پانصد", "ششصد", "هفتصد", "هشتصد", "نهصد"];
const SCALE = ["", "هزار", "میلیون", "میلیارد", "تریلیون"];

function w3(n) {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const p = [];
  if (h) p.push(HUND[h] || "");
  if (r) {
    if (r < 20) p.push(ONES[r] || "");
    else {
      const t = Math.floor(r / 10);
      const o = r % 10;
      p.push(o ? `${TENS[t]} و ${ONES[o]}` : TENS[t] || "");
    }
  }
  return p.filter(Boolean).join(" و ");
}

export function words(n) {
  let v = Math.abs(Math.round(n));
  if (!v) return "صفر";
  const g = [];
  let i = 0;
  while (v > 0 && i < SCALE.length) {
    const c = v % 1000;
    if (c) g.unshift(w3(c) + (SCALE[i] ? " " + SCALE[i] : ""));
    v = Math.floor(v / 1000);
    i++;
  }
  return g.join(" و ");
}

/* ---------------- settings ---------------- */

export function presetList(settings) {
  return (settings.presets || "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function normSettings(saved) {
  const base = JSON.parse(JSON.stringify(DEFAULTS));
  if (!saved || typeof saved !== "object") return base;
  const s = { ...base, ...saved, kind: "settings" };
  const legacy = saved;
  if (!Array.isArray(saved.accounts)) {
    s.accounts =
      legacy.card || legacy.sheba
        ? [{ id: "a_1", bank: "", card: legacy.card || "", holder: legacy.holder || "", sheba: legacy.sheba || "" }]
        : [];
  }
  if (!Array.isArray(saved.signatures)) {
    s.signatures = legacy.signature ? [{ id: "g_1", name: "امضا", img: legacy.signature }] : [];
  }
  if (s.sep !== "." && s.sep !== ",") s.sep = ".";
  if (s.digits !== "fa") s.digits = "en";
  if (!s.unit) s.unit = "ریال";
  s.dueDays = Math.min(365, Math.max(0, num(s.dueDays) || 0));
  return s;
}

/* ---------------- invoice math ---------------- */

export function qtyBlank(i) {
  return i.qty === "" || i.qty == null;
}

export function qtyOf(i) {
  return qtyBlank(i) ? 1 : num(i.qty);
}

export function lineOf(i) {
  return qtyOf(i) * num(i.unit);
}

export function totals(inv) {
  let sub = 0;
  for (const i of inv.items || []) sub += lineOf(i);
  const disc = num(inv.discount);
  const base = Math.max(sub - disc, 0);
  const vat = Math.round(base * (num(inv.vatPct) / 100));
  return { sub, disc, vat, total: base + vat };
}

export function coOf(inv, companies) {
  return companies.find((c) => c.id === inv.clientId);
}

export function coName(inv, companies) {
  return coOf(inv, companies)?.name || inv.clientName || "بدون شرکت";
}

export function autoTitle(inv, companies) {
  const n = coName(inv, companies);
  const no = inv.no ? `\u2066${inv.no}\u2069` : "";
  return (n && n !== "بدون شرکت" ? n + " · " : "") + no;
}

export function invTitle(inv, companies) {
  return (inv.title && inv.title.trim()) || autoTitle(inv, companies);
}

export function isNiko(inv, companies) {
  const n = (coOf(inv, companies)?.name || inv.clientName || "")
    .replace(/[\u200c\s]/g, "")
    .toLowerCase();
  return n.includes("نیکوبار") || (n.includes("نیکو") && n.includes("آسیا"));
}

export function defAccIds(settings, company) {
  const a = settings.accounts || [];
  if (company?.accountId && a.some((x) => x.id === company.accountId)) return [company.accountId];
  return a.slice(0, 1).map((x) => x.id);
}

export function defSigId(settings) {
  return settings.signatures[0]?.id || "";
}

export function accsOf(inv, settings) {
  const all = settings.accounts || [];
  const ids = Array.isArray(inv.accountIds) ? inv.accountIds : all.slice(0, 1).map((a) => a.id);
  return all.filter((a) => ids.includes(a.id));
}

export function sigOf(inv, settings) {
  const all = settings.signatures || [];
  if (inv.sigId === undefined) return all[0] || null;
  return all.find((x) => x.id === inv.sigId) || null;
}

export function accName(a) {
  return [a.bank, a.card ? groupCard(a.card) : "", a.holder].filter(Boolean).join(" · ") || a.sheba || "حساب";
}

/* ---------------- factories ---------------- */

export function blankItem(settings, prev) {
  const presets = presetList(settings);
  return {
    id: uid(),
    desc: prev ? prev.desc : presets[0] || "",
    ref: "",
    owner: prev ? prev.owner : "",
    plate: "",
    qty: 1,
    unit: prev ? num(prev.unit) : 0,
  };
}

export function nextNo(invoices) {
  const y = jToday().slice(0, 4);
  let mx = 0;
  for (const i of invoices) {
    const m = String(i.no || "").match(/^(\d{4})-(\d+)$/);
    if (m && m[1] === y) mx = Math.max(mx, parseInt(m[2] || "0", 10));
  }
  return `${y}-${String(mx + 1).padStart(4, "0")}`;
}

export function newInvoice(settings, companies, invoices, clientId = "") {
  const c = companies.find((x) => x.id === clientId);
  const date = jToday();
  const dueDays = Math.min(365, Math.max(0, num(settings.dueDays) || 0));
  return {
    kind: "invoice",
    id: "inv_" + uid(),
    no: nextNo(invoices),
    date,
    dueDate: dueDays ? jAddDays(date, dueDays) : "",
    clientId: clientId || "",
    clientName: c?.name || "",
    subject: settings.subjectDefault,
    items: [blankItem(settings)],
    discount: 0,
    vatPct: 0,
    unit: settings.unit || "ریال",
    qtyLabel: c?.qtyLabel || "تعداد کامیون",
    priceLabel: "هزینه هر کامیون",
    accountIds: defAccIds(settings, c),
    sigId: defSigId(settings),
    letterhead: settings.lh !== false,
    title: "",
    status: "draft",
    note: "",
    createdAt: Date.now(),
    orientation: "portrait",
  };
}

export function blankCompany() {
  return {
    kind: "company",
    id: "",
    name: "",
    prefix: "شرکت محترم",
    qtyLabel: "تعداد کامیون",
    contact: "",
    phone: "",
    address: "",
    accountId: "",
  };
}

export function blankGoods() {
  return {
    id: "",
    created: "",
    date: jToday(),
    permit: "",
    company: "",
    owner: "",
    plate: "",
    trucks: "",
    qty: "",
    unit: "بسته",
    type: "",
    note: "",
  };
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function fixGoods(e) {
  const raw = String(e?.date || "");
  const date = normDate(ISO.test(raw) ? jal(new Date(raw + "T12:00:00")) : raw);
  const r = {
    id: e?.id ? String(e.id) : Date.now() + Math.random().toString(36).slice(2, 6),
    created: e?.created || new Date().toISOString(),
    date: date || jToday(),
    permit: e?.permit || "",
    company: e?.company || "",
    owner: e?.owner || "",
    plate: e?.plate || "",
    trucks: e?.trucks || "",
    qty: e?.qty || "",
    unit: e?.unit || "بسته",
    type: e?.type || "",
    note: e?.note || "",
    updatedAt: e?.updatedAt,
    updated: e?.updated,
  };
  if (!/^\d{4}\/\d{2}\/\d{2}$/.test(r.date)) r.date = jToday();
  return r;
}

/* ---------------- text output ---------------- */

export function invText(inv, settings, companies) {
  const t = totals(inv);
  const u = inv.unit || "ریال";
  const c = coOf(inv, companies);
  const dg = (x) => (settings.digits === "fa" ? toFa(x) : String(x));
  const mS = (n) => dg(fmtNum(n, settings.sep || "."));
  const L = [
    `صورتحساب شماره \u2066${dg(inv.no)}\u2069  |  تاریخ \u2066${dg(inv.date)}\u2069`,
    c ? `${c.prefix == null ? "شرکت محترم" : c.prefix} ${c.name}` : "",
    "",
  ];
  (inv.items || []).forEach((i, k) => {
    if (!(i.desc || num(i.unit))) return;
    L.push(
      `${dg(k + 1)}) ${i.desc}${i.ref ? " " + i.ref : ""}${i.owner ? " | " + i.owner : ""} | ${
        qtyBlank(i)
          ? mS(num(i.unit))
          : `${dg(num(i.qty))} × ${mS(num(i.unit))} = ${mS(lineOf(i))}`
      }`,
    );
  });
  L.push("");
  if (t.disc) L.push("تخفیف: " + mS(t.disc));
  if (t.vat) L.push("مالیات: " + mS(t.vat));
  L.push(`جمع کل: ${mS(t.total)} ${u} (${words(t.total)} ${u})`);
  for (const x of accsOf(inv, settings)) {
    const p = [];
    if (x.bank) p.push(x.bank);
    if (x.card) p.push("شماره کارت: " + dg(groupCard(x.card)));
    if (x.holder) p.push("به نام: " + x.holder);
    if (x.sheba) p.push("شماره شبا: " + toEn(x.sheba).toUpperCase());
    if (p.length) L.push("", p.join("\n"));
  }
  return L.filter((x, i, a) => !(x === "" && a[i - 1] === "")).join("\n");
}

export function waLink(inv, settings, companies) {
  const c = coOf(inv, companies);
  let ph = c?.phone ? toEn(c.phone).replace(/\D/g, "") : "";
  if (ph.startsWith("0")) ph = "98" + ph.slice(1);
  return `https://wa.me/${ph}?text=${encodeURIComponent(invText(inv, settings, companies))}`;
}

export function slugTitle(inv, companies) {
  return (
    invTitle(inv, companies)
      .replace(/[\u2066\u2069]/g, "")
      .replace(/[\\/:*?"<>|]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80) || "invoice"
  );
}

export function invoiceFromGoods(rows, settings, companies, invoices, company) {
  const inv = newInvoice(settings, companies, invoices, company.id);
  inv.clientName = company.name;
  inv.qtyLabel = company.qtyLabel || "تعداد کامیون";
  inv.priceLabel = "هزینه هر کامیون";
  const presets = presetList(settings);
  const defaultService = presets[0] || "هزینه‌های انجام امور گمرکی پروانه ترانزیت";
  const niko = isNiko(inv, companies);
  inv.items = rows.map((e) => {
    const truckCount = e.trucks === "" || e.trucks == null ? 1 : num(e.trucks);
    const extra = [];
    if (String(e.type || "").trim()) extra.push("نوع کالا: " + String(e.type).trim());
    if (!niko && String(e.plate || "").trim()) extra.push("پلاک: " + String(e.plate).trim());
    if (String(e.date || "").trim()) extra.push("تاریخ ورود: " + String(e.date).trim());
    return {
      id: uid(),
      desc: defaultService + (extra.length ? "\n" + extra.join(" | ") : ""),
      ref: toEn(e.permit || "").trim(),
      owner: String(e.owner || "").trim(),
      plate: String(e.plate || "").trim(),
      qty: truckCount > 0 ? truckCount : 1,
      unit: 0,
    };
  });
  inv.note = "";
  return inv;
}
