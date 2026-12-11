/* آمار و سری‌های نمودار — توابع خالص روی همان دادهٔ برنامه. */
import { J_MONTHS, coName, jKey, jNormMonth, jParts, jToday, lineOf, totals } from "./model.js";

export const MONTH_SHORT = ["فرو", "ارد", "خرد", "تیر", "مرد", "شهر", "مهر", "آبان", "آذر", "دی", "بهم", "اسف"];

export function monthKeyOf(inv) {
  const p = jParts(inv && inv.date);
  return p ? jKey(p.y, p.m) : "";
}

/** جمع مبلغ یک فاکتور برای نمودار (پیش‌نویس‌ها حساب نمی‌شوند). */
function amountOf(inv) {
  if (!inv || inv.status === "draft") return 0;
  return totals(inv).total;
}

/** n ماه اخیر، قدیمی به جدید. */
export function series(invoices, n = 6, opts = {}) {
  const p = jParts(jToday()) || { y: 1404, m: 1 };
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const ym = jNormMonth(p.y, p.m - i);
    const key = jKey(ym.y, ym.m);
    let total = 0;
    let count = 0;
    for (const inv of invoices || []) {
      if (monthKeyOf(inv) !== key) continue;
      total += amountOf(inv);
      count += 1;
    }
    out.push({
      key,
      total,
      count,
      label: opts.short === false ? J_MONTHS[ym.m - 1] : MONTH_SHORT[ym.m - 1],
      full: `${J_MONTHS[ym.m - 1]} ${ym.y}`,
      now: i === 0,
    });
  }
  return out;
}

export function statusSplit(invoices) {
  const out = {
    draft: { total: 0, count: 0 },
    sent: { total: 0, count: 0 },
    paid: { total: 0, count: 0 },
  };
  for (const inv of invoices || []) {
    const k = inv.status === "paid" ? "paid" : inv.status === "sent" ? "sent" : "draft";
    out[k].total += totals(inv).total;
    out[k].count += 1;
  }
  return out;
}

export function byCompany(invoices, companies) {
  const map = new Map();
  for (const inv of invoices || []) {
    const name = coName(inv, companies);
    const id = inv.clientId || name;
    const cur = map.get(id) || { id, name, total: 0, pending: 0, paid: 0, count: 0 };
    const t = totals(inv).total;
    cur.total += t;
    cur.count += 1;
    if (inv.status === "sent") cur.pending += t;
    if (inv.status === "paid") cur.paid += t;
    map.set(id, cur);
  }
  const list = [...map.values()].sort((a, b) => b.total - a.total);
  const top = list.length ? list[0].total : 0;
  return list.map((x) => ({ ...x, share: top ? Math.round((x.total / top) * 100) : 0 }));
}

export function topServices(invoices, n = 5) {
  const map = new Map();
  for (const inv of invoices || []) {
    if (inv.status === "draft") continue;
    for (const it of inv.items || []) {
      const name = String(it.desc || "").split("\n")[0].trim();
      if (!name) continue;
      map.set(name, (map.get(name) || 0) + lineOf(it));
    }
  }
  return [...map.entries()]
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total)
    .slice(0, n);
}

/** جمع کل، میانگین ماهانه و بهترین ماه. */
export function summary(invoices, n = 6) {
  const s = series(invoices, n);
  const total = s.reduce((a, x) => a + x.total, 0);
  const active = s.filter((x) => x.total > 0).length;
  let best = null;
  for (const x of s) if (!best || x.total > best.total) best = x;
  return {
    total,
    avg: active ? Math.round(total / active) : 0,
    best,
    months: s,
  };
}

export function growth(list) {
  if (!list || list.length < 2) return 0;
  const prev = list[list.length - 2].total;
  const now = list[list.length - 1].total;
  if (!prev) return now ? 100 : 0;
  return Math.round(((now - prev) / prev) * 100);
}
