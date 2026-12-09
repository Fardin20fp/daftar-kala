/* A4 صورت‌حساب: رندر HTML و CSS مخصوص چاپ. */
import {
  accsOf,
  coOf,
  esc,
  groupCard,
  isNiko,
  lineOf,
  num,
  qtyBlank,
  qtyOf,
  sigOf,
  toEn,
  toFa,
  totals,
  words,
} from "./model.js";

export const SHEET_CSS =
  ".sheet{width:794px;min-height:1123px;display:flex;flex-direction:column;background:#fff;color:#000;padding:44px 40px 36px;font-family:'Vazirmatn',Tahoma,sans-serif;font-size:15px;font-weight:500;line-height:1.9;direction:rtl;position:relative;box-sizing:border-box}" +
  ".sheet.landscape{width:1123px;min-height:794px;padding:32px 36px 28px}" +
  ".sheet *{box-sizing:border-box}" +
  ".sh-head{display:flex;justify-content:space-between;align-items:flex-start;gap:24px;border-bottom:2.5px solid #0a4f5a;padding-bottom:14px}" +
  ".sh-head.nolh{border-bottom:1px solid #5d7a80}" +
  ".sh-brand b{display:block;font-size:24px;font-weight:700;line-height:1.6;color:#0a4f5a}" +
  ".sh-brand span{font-size:14px}" +
  ".sh-meta{border-collapse:collapse;font-size:14px}" +
  ".sh-meta td{padding:1px 0}.sh-meta td:first-child{padding-left:14px}" +
  ".sh-n{direction:ltr;unicode-bidi:isolate;display:inline-block;font-weight:700}" +
  ".sh-to{margin-top:22px;font-weight:700;font-size:16px}" +
  ".sh-sub{margin:2px 0 12px}" +
  ".sh-tbl{width:100%;table-layout:fixed;border-collapse:collapse;font-size:14px}" +
  ".sh-tbl th,.sh-tbl td{border:1.5px solid #1d3a40;padding:6px 8px;vertical-align:middle;text-align:center}" +
  ".sh-tbl th{background:#e3edef;font-weight:700;border-bottom:2.5px solid #0a4f5a}" +
  ".sh-tbl td.l{text-wrap:balance;line-height:1.7;padding:7px 8px}" +
  ".sh-ref{font-size:13px;direction:ltr;text-align:center;margin-top:2px;font-weight:700}" +
  ".sh-tot{margin-top:14px;margin-inline-start:auto;width:56%;border-collapse:collapse;font-size:15px}" +
  ".sh-tot td{padding:4px 10px;border:1.5px solid #1d3a40}" +
  ".sh-tot td+td{text-align:left}" +
  ".sh-tot tr.g td{background:#e3edef;border:2.5px solid #0a4f5a;font-weight:700;font-size:16px}" +
  ".sh-words{margin-top:8px;font-size:14px}" +
  ".sh-pay{margin-top:18px}" +
  ".sh-pay p{margin:0 0 2px}" +
  ".sh-acc{border-top:1px solid #5d7a80;padding:5px 0}" +
  ".sh-ltr{direction:ltr;unicode-bidi:isolate;display:inline-block;font-weight:700}" +
  ".sh-note{margin-top:10px;font-size:14px}" +
  ".sh-foot{margin-top:22px;display:flex;justify-content:flex-end}" +
  ".sh-sign{position:relative;width:220px;height:96px;display:flex;align-items:center;justify-content:center}" +
  ".sh-sign img{position:absolute;top:0;bottom:0;left:0;right:0;margin:auto;max-height:92px;max-width:216px}" +
  ".sh-thx{position:relative;z-index:2;font-size:15px;font-weight:700}" +
  ".sh-contact{font-size:13px;border-top:1px solid #0a4f5a;padding-top:8px;margin-top:14px}" +
  ".sh-stamp{position:absolute;top:250px;left:56px;transform:rotate(-12deg);border:3px solid #14532d;color:#14532d;padding:0 18px;font-size:24px;font-weight:700;border-radius:8px;opacity:.75}" +
  /* نسخهٔ جمع‌وجور: برای صورت‌حساب‌های بلند تا در یک صفحهٔ A4 جا شوند. */
  ".sheet.compact{font-size:12.5px;line-height:1.5;padding:28px 32px 22px}" +
  ".sheet.compact.landscape{padding:20px 28px 18px}" +
  ".sheet.compact .sh-head{padding-bottom:8px}" +
  ".sheet.compact .sh-brand b{font-size:19px;line-height:1.4}" +
  ".sheet.compact .sh-brand span{font-size:12px}" +
  ".sheet.compact .sh-meta{font-size:12px}" +
  ".sheet.compact .sh-meta td{padding:0}" +
  ".sheet.compact .sh-to{margin-top:12px;font-size:14px}" +
  ".sheet.compact .sh-sub{margin:0 0 7px}" +
  ".sheet.compact .sh-tbl{font-size:11.5px}" +
  ".sheet.compact .sh-tbl th,.sheet.compact .sh-tbl td{padding:3px 6px;line-height:1.5}" +
  ".sheet.compact .sh-tbl td.l{line-height:1.5;padding:3px 6px}" +
  ".sheet.compact .sh-ref{font-size:10.5px;margin-top:0}" +
  ".sheet.compact .sh-tot{margin-top:8px;font-size:12.5px}" +
  ".sheet.compact .sh-tot td{padding:2px 8px}" +
  ".sheet.compact .sh-tot tr.g td{font-size:13.5px}" +
  ".sheet.compact .sh-words{margin-top:4px;font-size:11.5px}" +
  ".sheet.compact .sh-pay{margin-top:9px}" +
  ".sheet.compact .sh-note{font-size:11.5px;margin-top:6px}" +
  ".sheet.compact .sh-foot{margin-top:10px}" +
  ".sheet.compact .sh-sign{width:200px;height:58px}" +
  ".sheet.compact .sh-sign img{max-height:56px;max-width:186px}" +
  ".sheet.compact .sh-thx{font-size:13px}" +
  ".sheet.compact .sh-contact{font-size:11px;margin-top:8px;padding-top:6px}" +
  ".sheet.compact .sh-stamp{top:180px;font-size:20px}";

function dg(settings, x) {
  return settings.digits === "fa" ? toFa(x) : String(x);
}

function mS(settings, n) {
  return dg(settings, String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, settings.sep || "."));
}

function payHTML(inv, settings) {
  const list = accsOf(inv, settings);
  if (!list.length) return "";
  const cardTxt = (x) => `<span class="sh-ltr">${esc(dg(settings, groupCard(x.card)))}</span>`;
  const shebaTxt = (x) => `<span class="sh-ltr">${esc(toEn(x.sheba).toUpperCase())}</span>`;
  let out = `<div class="sh-pay">`;
  if (list.length === 1) {
    const x = list[0];
    out += x.card
      ? `<p>خواهشمند است مبلغ صورت‌حساب فوق به شماره کارت ${cardTxt(x)}${
          x.holder ? " به نام " + esc(x.holder) : ""
        } واریز نمایید.</p>`
      : `<p>خواهشمند است مبلغ صورت‌حساب فوق را${x.holder ? " به نام " + esc(x.holder) : ""} به حساب زیر واریز نمایید.</p>`;
    if (x.sheba) out += `<p>شماره شبا: ${shebaTxt(x)}</p>`;
  } else {
    out += `<p>خواهشمند است مبلغ صورت‌حساب فوق را به یکی از حساب‌های زیر واریز نمایید:</p>`;
    for (const x of list) {
      out += `<div class="sh-acc">${x.bank ? `<b>${esc(x.bank)}</b>  ` : ""}${
        x.holder ? "به نام " + esc(x.holder) : ""
      }${x.card ? `<br>شماره کارت: ${cardTxt(x)}` : ""}${x.sheba ? `<br>شماره شبا: ${shebaTxt(x)}` : ""}</div>`;
    }
  }
  return out + "</div>";
}

export function sheetHTML(inv, settings, companies) {
  const c = coOf(inv, companies);
  const t = totals(inv);
  const u = inv.unit || "ریال";
  const niko = isNiko(inv, companies);
  const to = c
    ? `${c.prefix == null ? "شرکت محترم" : c.prefix} ${c.name}`
    : inv.clientName
      ? `شرکت محترم ${inv.clientName}`
      : "";
  const items = (inv.items || []).filter((i) => i.desc || num(i.unit));
  const showQty = items.some((i) => !qtyBlank(i));

  const rows = items
    .map((i, k) => {
      if (niko) {
        return `<tr><td>${dg(settings, k + 1)}</td><td class="l">${
          i.owner ? `<b>صاحب کالا: ${esc(i.owner)}</b><br>` : ""
        }${esc(i.desc).replace(/\n/g, "<br>")}${
          i.ref ? `<div class="sh-ref">${esc(i.ref).replace(/\n/g, "<br>")}</div>` : ""
        }</td><td class="sh-ref">${esc(i.plate || "")}</td><td>${dg(settings, qtyOf(i))}</td><td><span class="sh-n">${mS(
          settings,
          num(i.unit),
        )}</span></td><td><span class="sh-n">${mS(settings, lineOf(i))}</span></td></tr>`;
      }
      return `<tr><td>${dg(settings, k + 1)}</td><td class="l">${esc(i.desc).replace(/\n/g, "<br>")}${
        i.ref ? `<div class="sh-ref">${esc(i.ref)}</div>` : ""
      }</td><td>${esc(i.owner)}</td>${
        showQty
          ? `<td>${qtyBlank(i) ? "" : dg(settings, num(i.qty))}</td><td><span class="sh-n">${mS(
              settings,
              num(i.unit),
            )}</span></td>`
          : ""
      }<td><span class="sh-n">${mS(settings, lineOf(i))}</span></td></tr>`;
    })
    .join("");

  const head = niko
    ? `<th style="width:42px">ردیف</th><th>شرح</th><th style="width:100px">ش. کامیون</th><th style="width:58px">تعداد</th><th style="width:112px">مبلغ واحد (ریال)</th><th style="width:112px">جمع کل</th>`
    : `<th style="width:40px">ردیف</th><th>شرح خدمات / نوع محموله</th><th style="width:116px">صاحب کالا</th>${
        showQty
          ? `<th style="width:66px">${esc(inv.qtyLabel || "تعداد")}</th><th style="width:106px">${esc(
              inv.priceLabel || "هزینه واحد",
            )}</th>`
          : ""
      }<th style="width:${showQty ? 108 : 150}px">مبلغ</th>`;

  let extra = "";
  if (t.disc || t.vat) {
    extra += `<tr><td>جمع ردیف‌ها</td><td><span class="sh-n">${mS(settings, t.sub)}</span></td></tr>`;
    if (t.disc) extra += `<tr><td>تخفیف</td><td><span class="sh-n">${mS(settings, t.disc)}</span></td></tr>`;
    if (t.vat)
      extra += `<tr><td>مالیات بر ارزش افزوده (${dg(settings, num(inv.vatPct))}٪)</td><td><span class="sh-n">${mS(
        settings,
        t.vat,
      )}</span></td></tr>`;
  }

  const sg = sigOf(inv, settings);
  const lh = inv.letterhead !== false;
  const lhmm = settings.lhMm == null ? 35 : num(settings.lhMm);
  const contact = [settings.phone ? `تلفن: ${esc(dg(settings, settings.phone))}` : "", settings.address ? esc(settings.address) : ""]
    .filter(Boolean)
    .join("  |  ");
  const sigOk = sg && sg.img && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(sg.img);

  return (
    `<div class="sheet${inv.orientation === "landscape" ? " landscape" : ""}">` +
    (inv.status === "paid" ? `<div class="sh-stamp">پرداخت شد</div>` : "") +
    (lh ? "" : `<div style="height:${Math.round(lhmm * 3.78)}px"></div>`) +
    `<div class="sh-head${lh ? "" : " nolh"}"><div class="sh-brand">${
      lh ? `<b>${esc(settings.issuer)}</b><span>${esc(settings.tagline)}</span>` : ""
    }</div><table class="sh-meta"><tr><td>شماره صورت‌حساب</td><td><span class="sh-n">${esc(
      dg(settings, inv.no),
    )}</span></td></tr><tr><td>تاریخ</td><td><span class="sh-n">${esc(dg(settings, inv.date))}</span></td></tr>${
      inv.dueDate
        ? `<tr><td>مهلت پرداخت</td><td><span class="sh-n">${esc(dg(settings, inv.dueDate))}</span></td></tr>`
        : ""
    }</table></div>` +
    `<div class="sh-to">${esc(to)}</div>` +
    `<div class="sh-sub">با سلام</div>` +
    `<div style="margin-bottom:10px">${esc(inv.subject)}</div>` +
    `<table class="sh-tbl"${niko ? ` style="font-size:13px;border:1px solid #555"` : ""}><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>` +
    `<table class="sh-tot">${extra}<tr class="g"><td>جمع کل به ${esc(u)}</td><td><span class="sh-n">${mS(
      settings,
      t.total,
    )}</span></td></tr></table>` +
    `<div class="sh-words">به حروف: ${words(t.total)} ${esc(u)}</div>` +
    payHTML(inv, settings) +
    (inv.note ? `<div class="sh-note">${esc(inv.note).replace(/\n/g, "<br>")}</div>` : "") +
    `<div class="sh-foot"><div class="sh-sign">${
      sigOk ? `<img alt="" src="${sg.img}">` : ""
    }<span class="sh-thx">${esc(settings.closing)}</span></div></div>` +
    (contact && lh ? `<div class="sh-contact">${contact}</div>` : "") +
    `</div>`
  );
}

/** یک سند مستقل و آمادهٔ چاپ/دانلود. */
export function printHtml(inv, settings, companies) {
  const title = String(inv.no || "invoice").replace(/[<>&"]/g, "");
  return `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>صورت‌حساب ${title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;500;700&display=swap">
<style>
html,body{margin:0;background:#e6ebed;font-family:Vazirmatn,Tahoma,sans-serif}
.bar{position:sticky;top:0;display:flex;gap:8px;justify-content:center;padding:10px;background:#fff;border-bottom:1px solid #d5dddd}
.bar button{font:inherit;font-size:14px;padding:9px 18px;border:0;border-radius:10px;background:#0f6e62;color:#fff;font-weight:700}
.wrap{overflow:auto;padding:10px 8px 24px;-webkit-overflow-scrolling:touch}
.wrap .sheet{margin:0 auto;box-shadow:0 8px 30px rgba(0,0,0,.12)}
@media (max-width:860px){.wrap .sheet{transform-origin:top center}}
@page{size:A4 ${inv.orientation === "landscape" ? "landscape" : "portrait"};margin:0}
@media print{html,body{background:#fff}.bar{display:none}.wrap{padding:0;overflow:visible}.wrap .sheet{transform:none!important;box-shadow:none}}
${SHEET_CSS}
</style></head><body>
<div class="bar"><button onclick="window.print()">چاپ / ذخیره PDF</button></div>
<div class="wrap">${sheetHTML(inv, settings, companies)}</div>
<script>
(function(){
  function fit(){
    var sheet=document.querySelector('.sheet'); if(!sheet) return;
    var pageH=sheet.classList.contains('landscape')?794:1123;
    sheet.style.zoom='1';
    if(sheet.offsetHeight<=pageH+2) return;
    sheet.classList.add('compact');
    if(sheet.offsetHeight<=pageH+2) return;
    var s=pageH/sheet.offsetHeight;
    if(s<0.5) return;
    sheet.style.zoom=String(s);
  }
  function run(){
    setTimeout(fit,60);
    if(document.fonts&&document.fonts.ready){document.fonts.ready.then(function(){setTimeout(fit,40);});}
  }
  if(document.readyState==='complete') run(); else window.addEventListener('load',run);
  window.addEventListener('beforeprint',fit);
})();
</script>
</body></html>`;
}
