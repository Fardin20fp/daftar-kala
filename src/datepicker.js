/* تقویم شمسی به‌شکل شیت پایین صفحه. */
import {
  J_MONTHS,
  dayTitle,
  jAddDays,
  jCell,
  jMonthLen,
  jNormMonth,
  jParts,
  jToday,
  jWeekday,
  normDate,
  toFa,
} from "./model.js";
import { closeSheet, icon, openSheet } from "./ui.js";

const WD = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

/**
 * انتخاب تاریخ. مقدار قبلی را می‌گیرد و تاریخ تازه را با onPick برمی‌گرداند.
 * opts.clearable = true یعنی می‌توان تاریخ را خالی کرد (برای مهلت پرداخت).
 */
export function pickDate(value, onPick, opts = {}) {
  let sel = normDate(value || "");
  if (!jParts(sel)) sel = "";
  const base = jParts(sel) || jParts(jToday());
  let vy = base.y;
  let vm = base.m;

  const api = openSheet({
    title: opts.title || "انتخاب تاریخ",
    body: `<div id="dp-body"></div>`,
    footer:
      `<div class="grid2">
        <button type="button" class="btn btn-primary" data-dp-today>${icon("calendar")} امروز</button>
        <button type="button" class="btn" data-dp-close>بستن</button>
      </div>` +
      (opts.clearable
        ? `<button type="button" class="btn btn-danger btn-block" data-dp-clear>بدون تاریخ</button>`
        : ""),
    onMount: ({ body, footer, close }) => {
      const host = body.querySelector("#dp-body");

      const choose = (v) => {
        onPick(v);
        close();
      };

      const draw = () => {
        const len = jMonthLen(vy, vm);
        const pad = jWeekday(vy, vm, 1);
        const today = jToday();
        let cells = "";
        for (let i = 0; i < pad; i++) cells += `<span class="cal-pad"></span>`;
        for (let d = 1; d <= len; d++) {
          const v = jCell(vy, vm, d);
          const cls = [
            "cal-day",
            v === sel ? "is-on" : "",
            v === today ? "is-today" : "",
            jWeekday(vy, vm, d) === 6 ? "is-hol" : "",
          ]
            .filter(Boolean)
            .join(" ");
          cells += `<button type="button" class="${cls}" data-d="${v}">${toFa(d)}</button>`;
        }
        host.innerHTML = `<div class="cal">
          <div class="cal-nav">
            <button type="button" class="icon-btn" data-nav="-1" aria-label="ماه قبل">${icon("chevron-right")}</button>
            <div class="cal-title">
              <b>${J_MONTHS[vm - 1]} ${toFa(vy)}</b>
              <small>${sel ? dayTitle(sel) : "تاریخی انتخاب نشده"}</small>
            </div>
            <button type="button" class="icon-btn" data-nav="1" aria-label="ماه بعد">${icon("chevron-left")}</button>
          </div>
          <div class="cal-week">${WD.map((w) => `<span>${w}</span>`).join("")}</div>
          <div class="cal-grid">${cells}</div>
          <div class="cal-quick">
            <button type="button" class="chip" data-set="today">امروز</button>
            <button type="button" class="chip" data-set="tomorrow">فردا</button>
            <button type="button" class="chip" data-set="d7">۷ روز بعد</button>
            <button type="button" class="chip" data-set="d30">۳۰ روز بعد</button>
          </div>
        </div>`;
      };

      host.addEventListener("click", (e) => {
        const nav = e.target.closest("[data-nav]");
        if (nav) {
          const n = jNormMonth(vy, vm + Number(nav.dataset.nav));
          vy = n.y;
          vm = n.m;
          draw();
          return;
        }
        const day = e.target.closest("[data-d]");
        if (day) {
          choose(day.dataset.d);
          return;
        }
        const quick = e.target.closest("[data-set]");
        if (quick) {
          const k = quick.dataset.set;
          const today = jToday();
          choose(k === "today" ? today : k === "tomorrow" ? jAddDays(today, 1) : k === "d7" ? jAddDays(today, 7) : jAddDays(today, 30));
        }
      });

      if (footer) {
        footer.querySelector("[data-dp-today]")?.addEventListener("click", () => choose(jToday()));
        footer.querySelector("[data-dp-close]")?.addEventListener("click", () => closeSheet());
        footer.querySelector("[data-dp-clear]")?.addEventListener("click", () => choose(""));
      }

      draw();
    },
  });

  return api;
}
